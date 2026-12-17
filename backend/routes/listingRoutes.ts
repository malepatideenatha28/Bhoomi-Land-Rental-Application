import path from 'path';
import { Router } from 'express';
import multer from 'multer';
import {
  getAnonClient,
  getDemoModeEnabled,
  getPrivilegedOrUserClient,
  isServiceRoleKeyValid,
  isSupabaseConfigured,
} from '../config/supabase.ts';
import {
  optionalAuth,
  requireAuth,
  type AuthenticatedRequest,
} from '../middleware/auth.ts';
import { uploadApiLimiter } from '../middleware/rateLimit.ts';
import {
  hasBorewell,
  matchesSubtype,
  matchesUsageOrPurpose,
  toAcres,
  toMonthlyPrice,
} from '../utils/listingMetrics.ts';
import { createListingSchema, updateListingSchema } from '../validators/schemas.ts';

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 },
});

const ALLOWED_IMAGE_MIME = ['image/jpeg', 'image/png', 'image/webp'];
const ALLOWED_VIDEO_MIME = ['video/mp4', 'video/webm', 'video/quicktime'];

function sanitizeFileName(name: string): string {
  const ext = path.extname(name).toLowerCase().replace(/[^a-z0-9.]/g, '');
  const base = path
    .basename(name, path.extname(name))
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 48);
  return `${Date.now()}_${base}${ext}`;
}

function enrichListingRow<T extends Record<string, unknown>>(row: T): Record<string, unknown> {
  const monthlyPrice = toMonthlyPrice(
    row.rental_price as number | string | null | undefined,
    row.payment_frequency as string | null | undefined
  );
  const areaAcres = toAcres(
    row.land_area as number | string | null | undefined,
    row.area_unit as string | null | undefined
  );
  const borewellAvailable = hasBorewell({
    borewell_available: row.borewell_available as boolean | null | undefined,
    water_source: row.water_source as string | null | undefined,
    additional_facilities: row.additional_facilities as string | null | undefined,
    description: row.description as string | null | undefined,
  });

  const cleaned: Record<string, unknown> = {
    ...row,
    monthly_price: monthlyPrice,
    area_acres: areaAcres,
    borewell_available: borewellAvailable,
  };
  delete cleaned.latitude;
  delete cleaned.longitude;
  delete cleaned.verification_status;
  delete cleaned.verification_reason;
  return cleaned;
}

function ensureWaterSourceIncludesBorewell(
  borewellAvailable: boolean | undefined,
  waterSource: string | null | undefined
): string | null | undefined {
  if (!borewellAvailable) return waterSource;
  const current = String(waterSource || '').trim();
  if (!current) return 'Borewell';
  if (/\bbore\s*well|\bborewell|\btube\s*well|\btubewell/i.test(current)) return current;
  return `${current}, Borewell`;
}

// Public Search, Filter, Sort & Paginate Land Listings
router.get('/', optionalAuth, async (req: AuthenticatedRequest, res) => {
  if (!isSupabaseConfigured()) {
    res.json({
      listings: [],
      stateFallbackListings: [],
      total: 0,
      page: 1,
      pageSize: 12,
      supabaseConfigured: false,
    });
    return;
  }

  const client = req.accessToken
    ? getPrivilegedOrUserClient(req.accessToken)
    : getAnonClient();
  if (!client) {
    res.json({
      listings: [],
      stateFallbackListings: [],
      total: 0,
      page: 1,
      pageSize: 12,
      supabaseConfigured: false,
    });
    return;
  }

  const page = Math.max(1, Number(req.query.page) || 1);
  const pageSize = Math.min(120, Math.max(1, Number(req.query.pageSize) || 12));
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  const ownerOnly = req.query.mine === 'true';
  if (ownerOnly && !req.userId) {
    res.status(401).json({ error: 'Authentication required to view your listings.' });
    return;
  }

  const stateId = typeof req.query.stateId === 'string' ? req.query.stateId.trim() : '';
  const districtId = typeof req.query.districtId === 'string' ? req.query.districtId.trim() : '';
  const city = typeof req.query.city === 'string' ? req.query.city.trim() : '';
  const landType = typeof req.query.landType === 'string' ? req.query.landType.trim() : '';
  const subtype = typeof req.query.subtype === 'string' ? req.query.subtype.trim() : '';
  const purpose = typeof req.query.purpose === 'string' ? req.query.purpose.trim() : '';
  const usage = typeof req.query.usage === 'string' ? req.query.usage.trim() : '';
  const effectivePurpose = purpose || usage;
  const soilType = typeof req.query.soilType === 'string' ? req.query.soilType.trim() : '';
  const waterSource = typeof req.query.waterSource === 'string' ? req.query.waterSource.trim() : '';
  const roadAccess = typeof req.query.roadAccess === 'string' ? req.query.roadAccess.trim() : '';
  const duration = typeof req.query.duration === 'string' ? req.query.duration.trim() : '';
  const borewellAvailable = req.query.borewellAvailable === 'true';
  const search = typeof req.query.q === 'string' ? req.query.q.trim() : '';

  const minBudget = Number(req.query.minBudget);
  const maxBudget = Number(req.query.maxBudget);
  const minArea = Number(req.query.minArea);
  const maxArea = Number(req.query.maxArea);
  const minRating = Number(req.query.minRating);
  const sort = typeof req.query.sort === 'string' ? req.query.sort : 'recent';

  const demoModeEnabled = await getDemoModeEnabled(client);
  const demoFilterParam = typeof req.query.demoMode === 'string' ? req.query.demoMode : '';

  const canJoinOwnerProfile = Boolean(req.accessToken && isServiceRoleKeyValid()) || ownerOnly;

  const hasMinBudget = !Number.isNaN(minBudget) && minBudget > 0;
  const hasMaxBudget = !Number.isNaN(maxBudget) && maxBudget > 0;
  const hasMinArea = !Number.isNaN(minArea) && minArea > 0;
  const hasMaxArea = !Number.isNaN(maxArea) && maxArea > 0;

  const needsNormalizedFilter = Boolean(
    subtype ||
      effectivePurpose ||
      borewellAvailable ||
      hasMinBudget ||
      hasMaxBudget ||
      hasMinArea ||
      hasMaxArea ||
      sort === 'price_asc' ||
      sort === 'price_desc' ||
      sort === 'area_desc'
  );

  const runQuery = (
    includeViewCount: boolean,
    includeIsDemo: boolean,
    includeMedia: boolean,
    includeBorewell: boolean,
    opts?: { excludeDistrictId?: string; limitOverride?: number }
  ) => {
    const selectClause: string = [
      'id, owner_id, title, owner_name',
      req.userId ? 'contact_number' : null,
      includeIsDemo ? 'is_demo' : null,
      'state_id, state_name, district_id, district_name, city_village, land_type, intended_usage, land_area, area_unit, rental_price, payment_frequency, rental_duration, soil_type, water_availability, water_source, electricity_availability, road_accessibility, additional_facilities, description, status, average_rating, review_count',
      includeBorewell ? 'borewell_available' : null,
      includeViewCount ? 'view_count' : null,
      'created_at, updated_at',
      canJoinOwnerProfile ? 'owner:profiles!land_listings_owner_id_fkey(avatar_url, full_name)' : null,
      includeMedia ? 'land_media(id, media_type, public_url, file_name, sort_order)' : null,
    ]
      .filter(Boolean)
      .join(', ');

    let q = client.from('land_listings').select(selectClause, { count: 'exact' });

    if (ownerOnly) {
      q = q.eq('owner_id', req.userId!);
    } else {
      q = q.in('status', ['published', 'rented']);
      if (includeIsDemo) {
        if (demoFilterParam === 'genuine' || (!demoModeEnabled && demoFilterParam !== 'all')) {
          q = q.eq('is_demo', false);
        } else if (demoFilterParam === 'only' || demoFilterParam === 'demo') {
          q = q.eq('is_demo', true);
        }
      }
    }

    if (stateId) q = q.eq('state_id', stateId);
    if (opts?.excludeDistrictId) {
      q = q.neq('district_id', opts.excludeDistrictId);
    } else if (districtId) {
      q = q.eq('district_id', districtId);
    }
    if (!opts?.excludeDistrictId) {
      if (city) q = q.ilike('city_village', `%${city}%`);
    }
    if (landType === 'agricultural' || landType === 'commercial') {
      q = q.eq('land_type', landType);
    }

    if (!opts?.excludeDistrictId) {
      if (soilType) q = q.ilike('soil_type', `%${soilType}%`);
      if (waterSource) q = q.ilike('water_source', `%${waterSource}%`);
      if (roadAccess) q = q.ilike('road_accessibility', `%${roadAccess}%`);
      if (duration) q = q.ilike('rental_duration', `%${duration}%`);

      if (req.query.waterAvailable === 'true') q = q.eq('water_availability', true);
      if (req.query.electricityAvailable === 'true') {
        q = q.eq('electricity_availability', true);
      } else if (req.query.electricityAvailable === 'false') {
        q = q.eq('electricity_availability', false);
      }
      if (req.query.roadAvailable === 'true') {
        q = q.not('road_accessibility', 'is', null).neq('road_accessibility', '');
      }
      if (!Number.isNaN(minRating) && minRating > 0) q = q.gte('average_rating', minRating);

      if (search) {
        const safeQ = search.replace(/[%_,()]/g, ' ').trim();
        if (safeQ) {
          q = q.or(
            `title.ilike.%${safeQ}%,intended_usage.ilike.%${safeQ}%,city_village.ilike.%${safeQ}%,district_name.ilike.%${safeQ}%,state_name.ilike.%${safeQ}%`
          );
        }
      }
    }

    if (opts?.limitOverride) {
      if (!ownerOnly) q = q.order('status', { ascending: true });
      if (includeIsDemo) q = q.order('is_demo', { ascending: true });
      q = q.order('created_at', { ascending: false });
      return q.limit(opts.limitOverride);
    }

    if (needsNormalizedFilter) {
      return q.limit(500);
    }

    if (sort === 'rating_desc') {
      if (!ownerOnly) q = q.order('status', { ascending: true });
      q = q.order('average_rating', { ascending: false });
    } else {
      if (!ownerOnly) q = q.order('status', { ascending: true });
      if (includeIsDemo) {
        q = q.order('is_demo', { ascending: true });
      }
      q = q.order('created_at', { ascending: false });
    }

    return q.range(from, to);
  };

  let includeView = true;
  let includeDemo = true;
  let includeMedia = true;
  let includeBorewell = true;
  let { data, count, error } = await runQuery(
    includeView,
    includeDemo,
    includeMedia,
    includeBorewell
  );
  for (let attempt = 0; attempt < 4 && error; attempt++) {
    const msg = error.message || '';
    let retry = false;
    if (msg.includes('view_count') && includeView) {
      includeView = false;
      retry = true;
    }
    if (msg.includes('is_demo') && includeDemo) {
      includeDemo = false;
      retry = true;
    }
    if (msg.includes('land_media') && includeMedia) {
      includeMedia = false;
      retry = true;
    }
    if (msg.includes('borewell_available') && includeBorewell) {
      includeBorewell = false;
      retry = true;
    }
    if (!retry) break;
    const fallback = await runQuery(includeView, includeDemo, includeMedia, includeBorewell);
    data = fallback.data;
    count = fallback.count;
    error = fallback.error;
  }
  if (error) {
    res.status(500).json({ error: error.message });
    return;
  }

  let rows = ((data || []) as unknown as Record<string, unknown>[]).map(enrichListingRow);
  let total = count ?? rows.length;

  if (needsNormalizedFilter) {
    rows = rows.filter((row) => {
      const monthly = Number(row.monthly_price || 0);
      const acres = Number(row.area_acres || 0);
      if (hasMinBudget && monthly < minBudget) return false;
      if (hasMaxBudget && monthly > maxBudget) return false;
      if (hasMinArea && acres < minArea) return false;
      if (hasMaxArea && acres > maxArea) return false;
      if (borewellAvailable && !row.borewell_available) return false;
      if (
        subtype &&
        !matchesSubtype(
          {
            intended_usage: row.intended_usage as string | null,
            title: row.title as string | null,
            description: row.description as string | null,
            land_type: row.land_type as string | null,
          },
          subtype
        )
      ) {
        return false;
      }
      if (
        effectivePurpose &&
        !matchesUsageOrPurpose(
          {
            intended_usage: row.intended_usage as string | null,
            title: row.title as string | null,
            description: row.description as string | null,
          },
          effectivePurpose
        )
      ) {
        return false;
      }
      return true;
    });

    const statusRank = (r: Record<string, unknown>) =>
      String(r.status || 'published') === 'published' ? 0 : 1;

    rows.sort((a, b) => {
      if (!ownerOnly) {
        const sr = statusRank(a) - statusRank(b);
        if (sr !== 0) return sr;
      }
      if (sort === 'price_asc') {
        return Number(a.monthly_price || 0) - Number(b.monthly_price || 0);
      }
      if (sort === 'price_desc') {
        return Number(b.monthly_price || 0) - Number(a.monthly_price || 0);
      }
      if (sort === 'area_desc') {
        return Number(b.area_acres || 0) - Number(a.area_acres || 0);
      }
      if (sort === 'rating_desc') {
        return Number(b.average_rating || 0) - Number(a.average_rating || 0);
      }
      const demoDiff = (a.is_demo ? 1 : 0) - (b.is_demo ? 1 : 0);
      if (demoDiff !== 0) return demoDiff;
      return String(b.created_at || '').localeCompare(String(a.created_at || ''));
    });

    total = rows.length;
    rows = rows.slice(from, to + 1);
  }

  let stateFallbackListings: Record<string, unknown>[] = [];
  if (!ownerOnly && stateId && districtId && total === 0) {
    const fbRes = await runQuery(includeView, includeDemo, includeMedia, includeBorewell, {
      excludeDistrictId: districtId,
      limitOverride: 6,
    });
    if (!fbRes.error && fbRes.data) {
      stateFallbackListings = (fbRes.data as unknown as Record<string, unknown>[]).map(
        enrichListingRow
      );
    }
  }

  const hasFiltersApplied = Boolean(
    stateId ||
      districtId ||
      city ||
      landType ||
      subtype ||
      effectivePurpose ||
      soilType ||
      waterSource ||
      roadAccess ||
      duration ||
      search ||
      borewellAvailable ||
      req.query.minBudget ||
      req.query.maxBudget ||
      req.query.minArea ||
      req.query.maxArea ||
      req.query.minRating ||
      req.query.waterAvailable === 'true' ||
      req.query.electricityAvailable === 'true' ||
      req.query.roadAvailable === 'true'
  );

  // Record search history for authenticated users whenever search/filters are applied
  if (req.userId && !ownerOnly && hasFiltersApplied && page === 1) {
    const authClient = getPrivilegedOrUserClient(req.accessToken);
    if (authClient) {
      const filtersPayload = {
        q: search,
        stateId,
        districtId,
        city,
        landType,
        subtype,
        purpose: effectivePurpose,
        minBudget: req.query.minBudget ? String(req.query.minBudget) : '',
        maxBudget: req.query.maxBudget ? String(req.query.maxBudget) : '',
        minArea: req.query.minArea ? String(req.query.minArea) : '',
        maxArea: req.query.maxArea ? String(req.query.maxArea) : '',
        duration,
        soilType,
        waterSource,
        roadAccess,
        waterAvailable: req.query.waterAvailable === 'true',
        borewellAvailable,
        electricityAvailable: req.query.electricityAvailable === 'true',
        roadAvailable: req.query.roadAvailable === 'true',
        minRating: req.query.minRating ? String(req.query.minRating) : '',
        sort,
      };
      const summaryParts = [
        search,
        subtype,
        effectivePurpose,
        landType || '',
        city,
        stateId,
        borewellAvailable ? 'Borewell' : '',
        req.query.maxBudget ? `Max ₹${req.query.maxBudget}/mo` : '',
      ].filter(Boolean);
      const queryText = summaryParts.join(' · ') || 'Filtered Land Search';

      await authClient.from('search_history').insert({
        user_id: req.userId,
        query_text: queryText,
        filters_json: filtersPayload,
        result_count: total,
      });

      await authClient.from('activity_logs').insert({
        user_id: req.userId,
        action_type: 'land_search',
        entity_type: 'search_history',
        entity_id: null,
        details_json: {
          query_text: queryText,
          result_count: total,
          filters: filtersPayload,
        },
      });
    }
  }

  res.json({
    listings: rows,
    stateFallbackListings,
    total,
    page,
    pageSize,
    demoModeEnabled,
    supabaseConfigured: true,
  });
});

// Get Single Land Listing Detail (protects private contact details for unauthenticated users)
router.get('/:id', optionalAuth, async (req: AuthenticatedRequest, res) => {
  if (!isSupabaseConfigured()) {
    res.status(503).json({ error: 'Database not configured.' });
    return;
  }

  const client = req.accessToken
    ? getPrivilegedOrUserClient(req.accessToken)
    : getAnonClient();
  if (!client) {
    res.status(503).json({ error: 'Database client unavailable.' });
    return;
  }

  const canJoinDetailProfile = Boolean(req.accessToken && isServiceRoleKeyValid());
  let { data: listing, error } = canJoinDetailProfile
    ? await client
        .from('land_listings')
        .select(
          `*, owner:profiles!land_listings_owner_id_fkey(avatar_url, full_name), land_media(id, media_type, public_url, file_name, mime_type, sort_order)`
        )
        .eq('id', req.params.id)
        .maybeSingle()
    : await client
        .from('land_listings')
        .select(
          `*, land_media(id, media_type, public_url, file_name, mime_type, sort_order)`
        )
        .eq('id', req.params.id)
        .maybeSingle();

  if (error?.message?.includes('land_media')) {
    const fallback = await client
      .from('land_listings')
      .select('*')
      .eq('id', req.params.id)
      .maybeSingle();
    listing = fallback.data;
    error = fallback.error;
  }

  if (error) {
    res.status(500).json({ error: error.message });
    return;
  }
  if (!listing) {
    res.status(404).json({ error: 'Land listing not found.' });
    return;
  }

  const isOwnerOrAdmin =
    req.userId && (listing.owner_id === req.userId || req.profile?.role === 'admin');

  if (!['published', 'rented'].includes(String(listing.status)) && !isOwnerOrAdmin) {
    res.status(403).json({ error: 'This listing is not publicly available.' });
    return;
  }

  // Share authorized limited owner info: full address/contact only to authenticated users
  const safeListing = enrichListingRow(listing as unknown as Record<string, unknown>);
  if (!req.userId) {
    safeListing.contact_number = 'Sign in to view';
    safeListing.email = 'Sign in to view';
    safeListing.full_address = `${listing.city_village}, ${listing.district_name}, ${listing.state_name}`;
  }

  // Safely increment view_count via SECURITY DEFINER RPC and log recently viewed land
  try {
    const { data: rpcCount, error: rpcErr } = await client.rpc('increment_listing_view_count', {
      target_listing_id: listing.id,
    });
    if (!rpcErr && typeof rpcCount === 'number') {
      safeListing.view_count = rpcCount;
    } else if (typeof listing.view_count === 'number') {
      safeListing.view_count = listing.view_count;
    }
  } catch {
    // Ignore if RPC is not yet created
  }

  if (req.userId) {
    const authClient = getPrivilegedOrUserClient(req.accessToken);
    if (authClient) {
      await authClient.from('activity_logs').insert({
        user_id: req.userId,
        action_type: 'land_viewed',
        entity_type: 'land_listing',
        entity_id: listing.id,
        details_json: {
          title: listing.title,
          location: `${listing.district_name}, ${listing.state_name}`,
          rental_price: listing.rental_price,
          is_demo: Boolean(listing.is_demo),
        },
      });
    }
  }

  res.json({ listing: safeListing });
});

// Create Land Listing (Authenticated Owners)
router.post('/', requireAuth, async (req: AuthenticatedRequest, res) => {
  const parsed = createListingSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Validation failed.', details: parsed.error.flatten() });
    return;
  }

  const client = getPrivilegedOrUserClient(req.accessToken);
  if (!client || !req.userId) {
    res.status(503).json({ error: 'Database unavailable.' });
    return;
  }

  const { borewell_available, ...rest } = parsed.data;
  const insertPayload: Record<string, unknown> = {
    ...rest,
    water_source: ensureWaterSourceIncludesBorewell(borewell_available, rest.water_source),
    owner_id: req.userId,
    is_demo: false,
  };
  if (typeof borewell_available === 'boolean') {
    insertPayload.borewell_available = borewell_available;
  }

  let { data, error } = await client
    .from('land_listings')
    .insert(insertPayload)
    .select()
    .single();

  if (error?.message?.includes('borewell_available')) {
    delete insertPayload.borewell_available;
    const fb = await client.from('land_listings').insert(insertPayload).select().single();
    data = fb.data;
    error = fb.error;
  }

  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }

  await client.from('activity_logs').insert({
    user_id: req.userId,
    action_type: 'listing_created',
    entity_type: 'land_listing',
    entity_id: data.id,
    details_json: { title: data.title },
  });

  res.status(201).json({ listing: enrichListingRow(data as unknown as Record<string, unknown>) });
});

// Update Own Listing
router.patch('/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
  const parsed = updateListingSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Validation failed.', details: parsed.error.flatten() });
    return;
  }

  const client = getPrivilegedOrUserClient(req.accessToken);
  if (!client || !req.userId) {
    res.status(503).json({ error: 'Database unavailable.' });
    return;
  }

  const { data: existing } = await client
    .from('land_listings')
    .select('id, owner_id, water_source')
    .eq('id', req.params.id)
    .maybeSingle();

  if (!existing) {
    res.status(404).json({ error: 'Listing not found.' });
    return;
  }
  if (existing.owner_id !== req.userId && req.profile?.role !== 'admin') {
    res.status(403).json({ error: 'You can only edit your own listings.' });
    return;
  }

  const { borewell_available, ...rest } = parsed.data;
  const updatePayload: Record<string, unknown> = { ...rest };
  if (typeof borewell_available === 'boolean') {
    updatePayload.borewell_available = borewell_available;
    const baseWater =
      rest.water_source !== undefined ? rest.water_source : existing.water_source;
    if (borewell_available) {
      updatePayload.water_source = ensureWaterSourceIncludesBorewell(true, baseWater);
    }
  }

  let { data, error } = await client
    .from('land_listings')
    .update(updatePayload)
    .eq('id', req.params.id)
    .select()
    .single();

  if (error?.message?.includes('borewell_available')) {
    delete updatePayload.borewell_available;
    const fb = await client
      .from('land_listings')
      .update(updatePayload)
      .eq('id', req.params.id)
      .select()
      .single();
    data = fb.data;
    error = fb.error;
  }

  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }

  res.json({ listing: enrichListingRow(data as unknown as Record<string, unknown>) });
});

// Delete Own Listing
router.delete('/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
  const client = getPrivilegedOrUserClient(req.accessToken);
  if (!client || !req.userId) {
    res.status(503).json({ error: 'Database unavailable.' });
    return;
  }

  const { data: existing } = await client
    .from('land_listings')
    .select('id, owner_id')
    .eq('id', req.params.id)
    .maybeSingle();

  if (!existing) {
    res.status(404).json({ error: 'Listing not found.' });
    return;
  }
  if (existing.owner_id !== req.userId && req.profile?.role !== 'admin') {
    res.status(403).json({ error: 'You can only delete your own listings.' });
    return;
  }

  const { error } = await client.from('land_listings').delete().eq('id', req.params.id);
  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }

  res.json({ deleted: true });
});

// Upload Land Image or Video to Supabase Storage
router.post(
  '/:id/media',
  requireAuth,
  uploadApiLimiter,
  upload.single('file'),
  async (req: AuthenticatedRequest, res) => {
    const file = req.file;
    if (!file) {
      res.status(400).json({ error: 'No file uploaded.' });
      return;
    }

    const client = getPrivilegedOrUserClient(req.accessToken);
    if (!client || !req.userId) {
      res.status(503).json({ error: 'Database unavailable.' });
      return;
    }

    const { data: listing } = await client
      .from('land_listings')
      .select('id, owner_id')
      .eq('id', req.params.id)
      .maybeSingle();

    if (!listing) {
      res.status(404).json({ error: 'Listing not found.' });
      return;
    }
    if (listing.owner_id !== req.userId && req.profile?.role !== 'admin') {
      res.status(403).json({ error: 'Unauthorized to upload media for this listing.' });
      return;
    }

    const isImage = ALLOWED_IMAGE_MIME.includes(file.mimetype);
    const isVideo = ALLOWED_VIDEO_MIME.includes(file.mimetype);
    if (!isImage && !isVideo) {
      res.status(400).json({
        error: 'Unsupported file type. Allowed images: JPEG, PNG, WebP. Allowed videos: MP4, WebM, MOV.',
      });
      return;
    }

    if (isImage && file.size > 5 * 1024 * 1024) {
      res.status(400).json({ error: 'Images must be 5 MB or smaller.' });
      return;
    }

    const bucket = isImage ? 'land-images' : 'land-videos';
    const storagePath = `${req.userId}/${listing.id}/${sanitizeFileName(file.originalname)}`;

    const { error: uploadErr } = await client.storage
      .from(bucket)
      .upload(storagePath, file.buffer, {
        contentType: file.mimetype,
        upsert: false,
      });

    if (uploadErr) {
      res.status(400).json({ error: `Storage upload failed: ${uploadErr.message}` });
      return;
    }

    const { data: publicUrlData } = client.storage.from(bucket).getPublicUrl(storagePath);

    const { data: mediaRecord, error: dbErr } = await client
      .from('land_media')
      .insert({
        listing_id: listing.id,
        owner_id: req.userId,
        media_type: isImage ? 'image' : 'video',
        storage_path: storagePath,
        public_url: publicUrlData.publicUrl,
        file_name: file.originalname,
        mime_type: file.mimetype,
        size_bytes: file.size,
      })
      .select()
      .single();

    if (dbErr) {
      res.status(400).json({ error: dbErr.message });
      return;
    }

    res.status(201).json({ media: mediaRecord });
  }
);

// Delete Specific Land Media Item
router.delete('/:id/media/:mediaId', requireAuth, async (req: AuthenticatedRequest, res) => {
  const client = getPrivilegedOrUserClient(req.accessToken);
  if (!client || !req.userId) {
    res.status(503).json({ error: 'Database unavailable.' });
    return;
  }

  const { data: media } = await client
    .from('land_media')
    .select('id, owner_id, media_type, storage_path')
    .eq('id', req.params.mediaId)
    .eq('listing_id', req.params.id)
    .maybeSingle();

  if (!media) {
    res.status(404).json({ error: 'Media item not found.' });
    return;
  }

  if (media.owner_id !== req.userId && req.profile?.role !== 'admin') {
    res.status(403).json({ error: 'Unauthorized to remove this media file.' });
    return;
  }

  const bucket = media.media_type === 'image' ? 'land-images' : 'land-videos';
  await client.storage.from(bucket).remove([media.storage_path]);

  const { error } = await client.from('land_media').delete().eq('id', media.id);
  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }

  res.json({ deleted: true });
});

// Retired: Ownership document verification (existing DB/storage data is preserved non-destructively)
router.post('/:id/verification', requireAuth, (_req, res) => {
  res.status(410).json({ error: 'Ownership document verification has been removed.' });
});

router.get('/:id/verification-docs', requireAuth, (_req, res) => {
  res.status(410).json({ error: 'Ownership document verification has been removed.' });
});

export default router;
