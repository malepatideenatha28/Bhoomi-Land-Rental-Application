import { Router } from 'express';
import { getDemoModeEnabled, getPrivilegedOrUserClient } from '../config/supabase.ts';
import { DEMO_LISTINGS_SEED } from '../data/demoListings.ts';
import { requireAuth, requireRole, type AuthenticatedRequest } from '../middleware/auth.ts';
import { normalizeAgreementStatus } from '../utils/listingMetrics.ts';

const router = Router();

// Protect every route in adminRoutes with requireAuth + requireRole(['admin'])
router.use(requireAuth, requireRole(['admin']));

function groupByMonth(dates: string[]): Array<{ month: string; count: number }> {
  const map = new Map<string, number>();
  for (const iso of dates) {
    if (!iso) continue;
    const month = iso.slice(0, 7);
    map.set(month, (map.get(month) || 0) + 1);
  }
  return Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, count]) => ({ month, count }));
}

router.get('/analytics', async (req: AuthenticatedRequest, res) => {
  const client = getPrivilegedOrUserClient(req.accessToken);
  if (!client) {
    res.status(503).json({ error: 'Database unavailable.' });
    return;
  }

  const [
    profilesRes,
    listingsRes,
    rentalsRes,
    agreementsRes,
    reviewsRes,
    searchesRes,
    aiConvsRes,
    aiMsgsRes,
    activityRes,
    demoModeEnabled,
  ] = await Promise.all([
    client.from('profiles').select('id, role, created_at'),
    client.from('land_listings').select('id, owner_id, land_type, status, rental_price, is_demo, created_at'),
    client.from('rental_requests').select('id, listing_id, seeker_id, status, created_at'),
    client.from('digital_agreements').select('id, listing_id, request_id, status, content_json, rental_amount, created_at'),
    client.from('reviews').select('id, rating, is_hidden, created_at'),
    client.from('search_history').select('id, created_at'),
    client.from('ai_conversations').select('id, created_at'),
    client.from('ai_messages').select('id, role, voice_transcript, created_at'),
    client.from('activity_logs').select('id, action_type, created_at'),
    getDemoModeEnabled(client),
  ]);

  const profiles = profilesRes.data || [];
  const listings = listingsRes.data || [];
  const rentals = rentalsRes.data || [];
  const agreements = agreementsRes.data || [];
  const reviews = reviewsRes.data || [];
  const searches = searchesRes.data || [];
  const aiConvs = aiConvsRes.data || [];
  const aiMsgs = aiMsgsRes.data || [];
  const activities = activityRes.data || [];

  const listingPriceMap = new Map<string, number>(
    listings.map((l) => [l.id, Number(l.rental_price || 0)])
  );
  const demoListingIdSet = new Set<string>(
    listings.filter((l) => Boolean(l.is_demo)).map((l) => l.id)
  );

  const genuineListingsArr = listings.filter((l) => !l.is_demo);
  const demoListingsArr = listings.filter((l) => Boolean(l.is_demo));

  const genuineRentals = rentals.filter((r) => !demoListingIdSet.has(r.listing_id));
  const demoRentals = rentals.filter((r) => demoListingIdSet.has(r.listing_id));

  const genuineAgreementsArr = agreements.filter(
    (a) => !a.listing_id || !demoListingIdSet.has(a.listing_id)
  );
  const demoAgreementsArr = agreements.filter(
    (a) => Boolean(a.listing_id) && demoListingIdSet.has(a.listing_id)
  );

  const acceptedGenuineRentals = genuineRentals.filter(
    (r) => r.status === 'accepted' || r.status === 'completed'
  );
  const acceptedRentals = rentals.filter(
    (r) => r.status === 'accepted' || r.status === 'completed'
  );
  const estimatedRentalValue = acceptedGenuineRentals.reduce(
    (sum, r) => sum + (listingPriceMap.get(r.listing_id) || 0),
    0
  );

  const activeOwnerIds = new Set(
    genuineListingsArr.map((l) => l.owner_id).filter((id): id is string => Boolean(id))
  );
  const activeSeekerIds = new Set(
    rentals.map((r) => r.seeker_id).filter((id): id is string => Boolean(id))
  );

  const metrics = {
    totalUsers: profiles.length,
    genuineUsers: profiles.length,
    totalOwners: profiles.filter((p) => p.role === 'land_owner').length,
    totalSeekers: profiles.filter((p) => p.role === 'land_seeker').length,
    activeOwners: activeOwnerIds.size,
    activeSeekers: activeSeekerIds.size,
    totalListings: listings.length,
    genuineListings: genuineListingsArr.length,
    demoListings: demoListingsArr.length,
    demoAgriculturalCount: demoListingsArr.filter((l) => l.land_type === 'agricultural').length,
    demoCommercialCount: demoListingsArr.filter((l) => l.land_type === 'commercial').length,
    genuineAgriculturalCount: genuineListingsArr.filter((l) => l.land_type === 'agricultural').length,
    genuineCommercialCount: genuineListingsArr.filter((l) => l.land_type === 'commercial').length,
    activeListings: listings.filter((l) => l.status === 'published').length,
    genuineActiveListings: genuineListingsArr.filter((l) => l.status === 'published').length,
    demoActiveListings: demoListingsArr.filter((l) => l.status === 'published').length,
    totalRentalRequests: rentals.length,
    genuineRentalRequests: genuineRentals.length,
    demoRentalRequests: demoRentals.length,
    acceptedRentalRequests: acceptedRentals.length,
    acceptedGenuineRequests: acceptedGenuineRentals.length,
    generatedAgreements: agreements.length,
    genuineAgreements: genuineAgreementsArr.length,
    demoAgreements: demoAgreementsArr.length,
    agreementStatusBreakdown: {
      draft: agreements.filter(
        (a) =>
          normalizeAgreementStatus({
            status: a.status,
            content_json: a.content_json as Record<string, unknown> | null,
          }) === 'draft'
      ).length,
      created: agreements.filter(
        (a) =>
          normalizeAgreementStatus({
            status: a.status,
            content_json: a.content_json as Record<string, unknown> | null,
          }) === 'created'
      ).length,
      standaloneAgreements: agreements.filter((a) => !a.request_id).length,
    },
    estimatedRentalValue,
    totalReviews: reviews.length,
    demoModeEnabled,
    targetDemoCount: DEMO_LISTINGS_SEED.length,
    userActivityStats: {
      totalSearches: searches.length,
      totalLandViews: activities.filter((a) => a.action_type === 'land_viewed').length,
      totalActivityLogs: activities.length,
      agreementDownloads: activities.filter((a) => a.action_type === 'agreement_pdf_downloaded').length,
    },
    aiInteractionStats: {
      totalConversations: aiConvs.length,
      totalMessages: aiMsgs.length,
      voiceMessages: aiMsgs.filter((m) => Boolean(m.voice_transcript)).length,
    },
  };

  const charts = {
    userGrowth: groupByMonth(profiles.map((p) => p.created_at)),
    listingGrowth: groupByMonth(genuineListingsArr.map((l) => l.created_at)),
    landTypeDistribution: [
      {
        name: 'Agricultural',
        value: listings.filter((l) => l.land_type === 'agricultural').length,
      },
      {
        name: 'Commercial',
        value: listings.filter((l) => l.land_type === 'commercial').length,
      },
    ],
    rentalStatusDistribution: [
      { name: 'Pending', value: rentals.filter((r) => r.status === 'pending').length },
      { name: 'Accepted', value: rentals.filter((r) => r.status === 'accepted').length },
      { name: 'Completed', value: rentals.filter((r) => r.status === 'completed').length },
      { name: 'Rejected', value: rentals.filter((r) => r.status === 'rejected').length },
      { name: 'Cancelled', value: rentals.filter((r) => r.status === 'cancelled').length },
    ],
  };

  res.json({ metrics, charts });
});

router.get('/users', async (req: AuthenticatedRequest, res) => {
  const client = getPrivilegedOrUserClient(req.accessToken);
  if (!client) {
    res.status(503).json({ error: 'Database unavailable.' });
    return;
  }

  const { data, error } = await client
    .from('profiles')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    res.status(500).json({ error: error.message });
    return;
  }
  res.json({ users: data || [] });
});

router.patch('/users/:id', async (req: AuthenticatedRequest, res) => {
  const client = getPrivilegedOrUserClient(req.accessToken);
  if (!client || !req.userId) {
    res.status(503).json({ error: 'Database unavailable.' });
    return;
  }

  const updates: Record<string, unknown> = {};
  if (typeof req.body?.is_active === 'boolean') updates.is_active = req.body.is_active;
  if (
    req.body?.role === 'user' ||
    req.body?.role === 'land_owner' ||
    req.body?.role === 'land_seeker' ||
    req.body?.role === 'admin'
  ) {
    updates.role = req.body.role;
  }

  const { data, error } = await client
    .from('profiles')
    .update(updates)
    .eq('id', req.params.id)
    .select()
    .single();

  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }

  await client.from('admin_audit_logs').insert({
    admin_id: req.userId,
    action: 'user_updated',
    target_table: 'profiles',
    target_id: req.params.id,
    details_json: updates,
  });

  res.json({ user: data });
});

router.get('/listings', async (req: AuthenticatedRequest, res) => {
  const client = getPrivilegedOrUserClient(req.accessToken);
  if (!client) {
    res.status(503).json({ error: 'Database unavailable.' });
    return;
  }

  const { data, error } = await client
    .from('land_listings')
    .select('*, land_media(id, public_url, media_type)')
    .order('created_at', { ascending: false });

  if (error) {
    res.status(500).json({ error: error.message });
    return;
  }
  res.json({ listings: data || [] });
});

router.patch('/listings/:id/status', async (req: AuthenticatedRequest, res) => {
  const status = req.body?.status;
  if (!['published', 'unpublished', 'draft', 'rented'].includes(status)) {
    res.status(400).json({ error: 'Invalid listing status.' });
    return;
  }
  const client = getPrivilegedOrUserClient(req.accessToken);
  if (!client || !req.userId) {
    res.status(503).json({ error: 'Database unavailable.' });
    return;
  }

  const { data, error } = await client
    .from('land_listings')
    .update({ status })
    .eq('id', req.params.id)
    .select()
    .single();

  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }

  await client.from('admin_audit_logs').insert({
    admin_id: req.userId,
    action: 'listing_status_changed',
    target_table: 'land_listings',
    target_id: req.params.id,
    details_json: { status },
  });

  res.json({ listing: data });
});

router.get('/verifications', (_req, res) => {
  res.status(410).json({ error: 'Ownership document verification has been removed.' });
});

router.post('/verifications/:listingId/decision', (_req, res) => {
  res.status(410).json({ error: 'Ownership document verification has been removed.' });
});

router.get('/rentals', async (req: AuthenticatedRequest, res) => {
  const client = getPrivilegedOrUserClient(req.accessToken);
  if (!client) {
    res.status(503).json({ error: 'Database unavailable.' });
    return;
  }
  const { data, error } = await client
    .from('rental_requests')
    .select(
      `*, listing:land_listings(title, district_name, state_name, rental_price),
       owner:profiles!rental_requests_owner_id_fkey(full_name, email),
       seeker:profiles!rental_requests_seeker_id_fkey(full_name, email)`
    )
    .order('created_at', { ascending: false });

  if (error) {
    res.status(500).json({ error: error.message });
    return;
  }
  res.json({ rentals: data || [] });
});

router.get('/agreements', async (req: AuthenticatedRequest, res) => {
  const client = getPrivilegedOrUserClient(req.accessToken);
  if (!client) {
    res.status(503).json({ error: 'Database unavailable.' });
    return;
  }
  const { data, error } = await client
    .from('digital_agreements')
    .select(
      `*, listing:land_listings(title, district_name, state_name),
       owner:profiles!digital_agreements_owner_id_fkey(full_name, email),
       seeker:profiles!digital_agreements_seeker_id_fkey(full_name, email)`
    )
    .order('created_at', { ascending: false });

  if (error) {
    res.status(500).json({ error: error.message });
    return;
  }
  const normalized = (data || []).map((a) => ({
    ...a,
    status: normalizeAgreementStatus({
      status: a.status,
      content_json: a.content_json as Record<string, unknown> | null,
    }),
  }));
  res.json({ agreements: normalized });
});

router.get('/reviews', async (req: AuthenticatedRequest, res) => {
  const client = getPrivilegedOrUserClient(req.accessToken);
  if (!client) {
    res.status(503).json({ error: 'Database unavailable.' });
    return;
  }
  const { data, error } = await client
    .from('reviews')
    .select(
      `*, listing:land_listings(title), reviewer:profiles!reviews_reviewer_id_fkey(full_name, email)`
    )
    .order('created_at', { ascending: false });

  if (error) {
    res.status(500).json({ error: error.message });
    return;
  }
  res.json({ reviews: data || [] });
});

router.patch('/reviews/:id/moderate', async (req: AuthenticatedRequest, res) => {
  const client = getPrivilegedOrUserClient(req.accessToken);
  if (!client || !req.userId) {
    res.status(503).json({ error: 'Database unavailable.' });
    return;
  }

  const isHidden = Boolean(req.body?.is_hidden);
  const reason = typeof req.body?.reason === 'string' ? req.body.reason : '';

  const { data, error } = await client
    .from('reviews')
    .update({
      is_hidden: isHidden,
      moderated_by: req.userId,
      moderation_reason: reason,
    })
    .eq('id', req.params.id)
    .select()
    .single();

  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }

  await client.from('admin_audit_logs').insert({
    admin_id: req.userId,
    action: isHidden ? 'review_hidden' : 'review_restored',
    target_table: 'reviews',
    target_id: req.params.id,
    details_json: { reason },
  });

  res.json({ review: data });
});

router.get('/audit-logs', async (req: AuthenticatedRequest, res) => {
  const client = getPrivilegedOrUserClient(req.accessToken);
  if (!client) {
    res.status(503).json({ error: 'Database unavailable.' });
    return;
  }
  const { data, error } = await client
    .from('admin_audit_logs')
    .select('*, admin:profiles!admin_audit_logs_admin_id_fkey(full_name, email)')
    .order('created_at', { ascending: false })
    .limit(100);

  if (error) {
    res.status(500).json({ error: error.message });
    return;
  }
  res.json({ logs: data || [] });
});

// Demo Data Management Endpoints
router.get('/demo/status', async (req: AuthenticatedRequest, res) => {
  const client = getPrivilegedOrUserClient(req.accessToken);
  if (!client) {
    res.status(503).json({ error: 'Database unavailable.' });
    return;
  }

  const [demoModeEnabled, listingsRes] = await Promise.all([
    getDemoModeEnabled(client),
    client
      .from('land_listings')
      .select('id, demo_key, title, owner_name, state_name, district_name, land_type, intended_usage, rental_price, payment_frequency, is_demo, status, created_at')
      .order('created_at', { ascending: false }),
  ]);

  if (listingsRes.error) {
    res.status(500).json({ error: listingsRes.error.message });
    return;
  }

  const all = listingsRes.data || [];
  const demoListings = all.filter((l) => Boolean(l.is_demo));
  const genuineListingCount = all.filter((l) => !l.is_demo).length;
  const demoAgriculturalCount = demoListings.filter((l) => l.land_type === 'agricultural').length;
  const demoCommercialCount = demoListings.filter((l) => l.land_type === 'commercial').length;

  res.json({
    demoModeEnabled,
    demoListingCount: demoListings.length,
    demoAgriculturalCount,
    demoCommercialCount,
    targetDemoCount: DEMO_LISTINGS_SEED.length,
    genuineListingCount,
    demoListings,
  });
});

router.post('/demo/toggle', async (req: AuthenticatedRequest, res) => {
  const enabled = Boolean(req.body?.enabled);
  const client = getPrivilegedOrUserClient(req.accessToken);
  if (!client || !req.userId) {
    res.status(503).json({ error: 'Database unavailable.' });
    return;
  }

  const { error } = await client.from('platform_settings').upsert(
    {
      id: 'global',
      demo_mode_enabled: enabled,
      updated_by: req.userId,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'id' }
  );

  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }

  await client.from('admin_audit_logs').insert({
    admin_id: req.userId,
    action: enabled ? 'demo_mode_enabled' : 'demo_mode_disabled',
    target_table: 'platform_settings',
    target_id: 'global',
    details_json: { demo_mode_enabled: enabled },
  });

  res.json({ demoModeEnabled: enabled });
});

router.post('/demo/generate', async (req: AuthenticatedRequest, res) => {
  const client = getPrivilegedOrUserClient(req.accessToken);
  if (!client || !req.userId) {
    res.status(503).json({ error: 'Database unavailable.' });
    return;
  }

  const rows = DEMO_LISTINGS_SEED.map((item) => ({
    owner_id: null,
    is_demo: true,
    demo_key: item.demo_key,
    title: item.title,
    owner_name: item.owner_name,
    contact_number: item.contact_number,
    email: item.email,
    state_id: item.state_id,
    state_name: item.state_name,
    district_id: item.district_id,
    district_name: item.district_name,
    city_village: item.city_village,
    full_address: item.full_address,
    land_type: item.land_type,
    intended_usage: item.intended_usage,
    land_area: item.land_area,
    area_unit: item.area_unit,
    rental_price: item.rental_price,
    payment_frequency: item.payment_frequency,
    rental_duration: item.rental_duration,
    soil_type: item.soil_type,
    water_availability: item.water_availability,
    water_source: item.water_source,
    electricity_availability: item.electricity_availability,
    road_accessibility: item.road_accessibility,
    additional_facilities: item.additional_facilities,
    description: item.description,
    status: 'published',
    verification_status: 'pending_verification',
    verification_reason: null,
    average_rating: item.average_rating,
    review_count: item.review_count,
    view_count: item.view_count,
  }));

  const CHUNK_SIZE = 50;
  const seedMap = new Map(DEMO_LISTINGS_SEED.map((item) => [item.demo_key, item]));
  const upsertedAll: Array<{ id: string; demo_key: string }> = [];

  for (let i = 0; i < rows.length; i += CHUNK_SIZE) {
    const chunk = rows.slice(i, i + CHUNK_SIZE);
    const { data: upserted, error } = await client
      .from('land_listings')
      .upsert(chunk, { onConflict: 'demo_key' })
      .select('id, demo_key');

    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }

    const batch = (upserted || []) as Array<{ id: string; demo_key: string }>;
    upsertedAll.push(...batch);

    const chunkIds = batch.map((row) => row.id);
    if (chunkIds.length > 0) {
      await client.from('land_media').delete().in('listing_id', chunkIds).is('owner_id', null);
      const mediaRows = batch.flatMap((row) => {
        const seed = seedMap.get(String(row.demo_key));
        if (!seed) return [];
        return [
          {
            listing_id: row.id,
            owner_id: null,
            is_demo: true,
            demo_key: `${seed.demo_key}-img-1`,
            media_type: 'image',
            storage_path: `demo/${seed.demo_key}.jpg`,
            public_url: seed.image_url,
            file_name: seed.image_name || `${seed.demo_key}.jpg`,
            mime_type: 'image/jpeg',
            size_bytes: 150000,
            sort_order: 0,
          },
        ];
      });
      if (mediaRows.length > 0) {
        const { error: mediaErr } = await client
          .from('land_media')
          .upsert(mediaRows, { onConflict: 'demo_key' });
        if (mediaErr) {
          res.status(400).json({ error: `Demo media sync failed: ${mediaErr.message}` });
          return;
        }
      }
    }
  }

  // Safely clean up any stale demo-only rows whose demo_key is no longer in the seed (never touch genuine listings)
  const validKeys = new Set(DEMO_LISTINGS_SEED.map((item) => item.demo_key));
  const { data: existingDemos } = await client
    .from('land_listings')
    .select('id, demo_key')
    .eq('is_demo', true)
    .is('owner_id', null);
  const staleIds = (existingDemos || [])
    .filter((d) => !d.demo_key || !validKeys.has(String(d.demo_key)))
    .map((d) => d.id);
  if (staleIds.length > 0) {
    await client.from('land_media').delete().in('listing_id', staleIds).is('owner_id', null);
    await client.from('land_listings').delete().in('id', staleIds).eq('is_demo', true).is('owner_id', null);
  }

  await client.from('admin_audit_logs').insert({
    admin_id: req.userId,
    action: 'demo_listings_generated',
    target_table: 'land_listings',
    target_id: 'demo_batch',
    details_json: {
      count: upsertedAll.length || rows.length,
      removedStale: staleIds.length,
    },
  });

  res.json({
    generatedCount: upsertedAll.length || rows.length,
    removedStale: staleIds.length,
  });
});

router.delete('/demo', async (req: AuthenticatedRequest, res) => {
  const client = getPrivilegedOrUserClient(req.accessToken);
  if (!client || !req.userId) {
    res.status(503).json({ error: 'Database unavailable.' });
    return;
  }

  const { data: demoRows, error: fetchErr } = await client
    .from('land_listings')
    .select('id')
    .eq('is_demo', true)
    .is('owner_id', null);

  if (fetchErr) {
    res.status(400).json({ error: fetchErr.message });
    return;
  }

  const demoIds = (demoRows || []).map((r) => r.id);
  if (demoIds.length > 0) {
    await client.from('digital_agreements').delete().in('listing_id', demoIds);
    await client.from('rental_requests').delete().in('listing_id', demoIds);
    await client.from('land_media').delete().in('listing_id', demoIds);
    const { error: delErr } = await client.from('land_listings').delete().in('id', demoIds);
    if (delErr) {
      res.status(400).json({ error: delErr.message });
      return;
    }
  }

  await client.from('admin_audit_logs').insert({
    admin_id: req.userId,
    action: 'demo_listings_removed',
    target_table: 'land_listings',
    target_id: 'demo_batch',
    details_json: { removedCount: demoIds.length },
  });

  res.json({ removedCount: demoIds.length });
});

export default router;
