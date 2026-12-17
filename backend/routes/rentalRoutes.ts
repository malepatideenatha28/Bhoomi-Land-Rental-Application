import { Router } from 'express';
import { getPrivilegedOrUserClient } from '../config/supabase.ts';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.ts';
import {
  createRentalRequestSchema,
  updateRentalStatusSchema,
} from '../validators/schemas.ts';

const router = Router();

export const VALID_RENTAL_TRANSITIONS: Record<string, readonly string[]> = {
  pending: ['accepted', 'rejected', 'cancelled'],
  accepted: ['completed', 'cancelled'],
  rejected: [],
  cancelled: [],
  completed: [],
};

export function isValidRentalTransition(fromStatus: string, toStatus: string): boolean {
  const allowed = VALID_RENTAL_TRANSITIONS[fromStatus];
  return Array.isArray(allowed) && allowed.includes(toStatus);
}

// Get rental requests for current user (as owner, seeker, or both)
router.get('/', requireAuth, async (req: AuthenticatedRequest, res) => {
  const client = getPrivilegedOrUserClient(req.accessToken);
  if (!client || !req.userId) {
    res.status(503).json({ error: 'Database unavailable.' });
    return;
  }

  const scope = typeof req.query.scope === 'string' ? req.query.scope : 'all';

  let query = client
    .from('rental_requests')
    .select(
      `*,
       listing:land_listings(id, title, owner_name, contact_number, email, state_name, district_name, city_village, rental_price, payment_frequency, land_area, area_unit, land_type, verification_status, is_demo),
       seeker:profiles!rental_requests_seeker_id_fkey(id, full_name, email, phone),
       owner:profiles!rental_requests_owner_id_fkey(id, full_name, email, phone),
       events:rental_request_events(id, event_type, old_status, new_status, note, created_at)`
    )
    .order('created_at', { ascending: false });

  if (scope === 'incoming') {
    query = query.eq('owner_id', req.userId);
  } else if (scope === 'outgoing') {
    query = query.eq('seeker_id', req.userId);
  } else if (req.profile?.role !== 'admin') {
    query = query.or(`owner_id.eq.${req.userId},seeker_id.eq.${req.userId}`);
  }

  const { data, error } = await query;
  if (error) {
    res.status(500).json({ error: error.message });
    return;
  }

  res.json({ requests: data || [] });
});

// Create Rental Request (Seeker)
router.post('/', requireAuth, async (req: AuthenticatedRequest, res) => {
  const parsed = createRentalRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid rental request.', details: parsed.error.flatten() });
    return;
  }

  const client = getPrivilegedOrUserClient(req.accessToken);
  if (!client || !req.userId) {
    res.status(503).json({ error: 'Database unavailable.' });
    return;
  }

  const { data: listing, error: listingErr } = await client
    .from('land_listings')
    .select('id, owner_id, owner_name, title, status, rental_price, is_demo')
    .eq('id', parsed.data.listing_id)
    .maybeSingle();

  if (listingErr || !listing) {
    res.status(404).json({ error: 'Land listing not found.' });
    return;
  }
  if (listing.status !== 'published') {
    res.status(400).json({ error: 'This land listing is not currently accepting rental requests.' });
    return;
  }
  if (listing.owner_id && listing.owner_id === req.userId) {
    res.status(400).json({ error: 'You cannot send a rental request to your own listing.' });
    return;
  }

  const isDemoListing = Boolean(listing.is_demo || !listing.owner_id);
  const proposedPrice =
    typeof parsed.data.proposed_price === 'number'
      ? parsed.data.proposed_price
      : Number(listing.rental_price || 0);

  const { data: requestRecord, error } = await client
    .from('rental_requests')
    .insert({
      listing_id: listing.id,
      seeker_id: req.userId,
      owner_id: listing.owner_id || null,
      proposed_price: proposedPrice,
      proposed_duration: parsed.data.proposed_duration,
      intended_purpose: parsed.data.intended_purpose,
      proposed_start_date: parsed.data.proposed_start_date,
      message: parsed.data.message,
      status: 'pending',
      is_demo: isDemoListing,
    })
    .select()
    .single();

  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }

  await client.from('rental_request_events').insert({
    request_id: requestRecord.id,
    actor_id: req.userId,
    event_type: 'request_submitted',
    old_status: null,
    new_status: 'pending',
    note:
      parsed.data.message ||
      (isDemoListing ? 'Demo rental request submitted for testing' : 'Rental request submitted'),
  });

  if (listing.owner_id) {
    await client.from('notifications').insert({
      user_id: listing.owner_id,
      title: 'New Rental Request',
      body: `A land seeker requested "${listing.title}" for ${parsed.data.intended_purpose} (₹${proposedPrice.toLocaleString('en-IN')}).`,
      type: 'rental_request',
      link_path: '/rent-requests',
    });
  } else {
    await client.from('notifications').insert({
      user_id: req.userId,
      title: 'Demo Rental Request Recorded',
      body: `Your demo rental request for "${listing.title}" is ready in Rent Request.`,
      type: 'rental_request',
      link_path: '/rent-requests',
    });
  }

  await client.from('activity_logs').insert({
    user_id: req.userId,
    action_type: 'rental_request_sent',
    entity_type: 'rental_request',
    entity_id: requestRecord.id,
    details_json: {
      listing_id: listing.id,
      title: listing.title,
      proposed_price: proposedPrice,
      intended_purpose: parsed.data.intended_purpose,
      is_demo: isDemoListing,
    },
  });

  res.status(201).json({ request: requestRecord });
});

// Update Rental Request Status (Accept, Reject, Cancel, Complete)
router.patch('/:id/status', requireAuth, async (req: AuthenticatedRequest, res) => {
  const parsed = updateRentalStatusSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid status update.', details: parsed.error.flatten() });
    return;
  }

  const client = getPrivilegedOrUserClient(req.accessToken);
  if (!client || !req.userId) {
    res.status(503).json({ error: 'Database unavailable.' });
    return;
  }

  const { data: existing, error: fetchErr } = await client
    .from('rental_requests')
    .select('*, listing:land_listings(title, is_demo)')
    .eq('id', req.params.id)
    .maybeSingle();

  if (fetchErr || !existing) {
    res.status(404).json({ error: 'Rental request not found.' });
    return;
  }

  const nextStatus = parsed.data.status;
  const isOwner = Boolean(existing.owner_id && existing.owner_id === req.userId);
  const isSeeker = existing.seeker_id === req.userId;
  const isAdmin = req.profile?.role === 'admin';
  const isDemoRequest = Boolean(existing.is_demo || existing.listing?.is_demo || !existing.owner_id);

  if (!isValidRentalTransition(existing.status, nextStatus)) {
    res.status(400).json({
      error: `Cannot change rental request status from "${existing.status}" to "${nextStatus}".`,
    });
    return;
  }

  if (
    (nextStatus === 'accepted' || nextStatus === 'rejected') &&
    !isOwner &&
    !isAdmin &&
    !(isDemoRequest && isSeeker)
  ) {
    res.status(403).json({ error: 'Only the landowner can accept or reject requests.' });
    return;
  }
  if (nextStatus === 'cancelled') {
    if (!isSeeker && !isOwner && !isAdmin) {
      res.status(403).json({ error: 'Unauthorized to cancel this request.' });
      return;
    }
    if (!isDemoRequest && isSeeker && !isOwner && !isAdmin && existing.status !== 'pending') {
      res.status(403).json({ error: 'Seekers can only cancel a pending rental request.' });
      return;
    }
  }
  if (
    nextStatus === 'completed' &&
    !isOwner &&
    !isAdmin &&
    !(isDemoRequest && isSeeker)
  ) {
    res.status(403).json({ error: 'Only the landowner or admin can mark a rental as completed.' });
    return;
  }

  const typedNote = parsed.data.note?.trim() || '';
  const canSetOwnerResponse = isOwner || isAdmin || (isDemoRequest && isSeeker);
  const responseNote = canSetOwnerResponse
    ? typedNote ||
      (isDemoRequest && isSeeker && !isOwner && nextStatus !== 'cancelled'
        ? `Simulated demo ${nextStatus} action (Demo Mode)`
        : existing.owner_response_note)
    : existing.owner_response_note;

  const { data: updated, error: updateErr } = await client
    .from('rental_requests')
    .update({
      status: nextStatus,
      owner_response_note: responseNote,
    })
    .eq('id', existing.id)
    .select()
    .single();

  if (updateErr) {
    res.status(400).json({ error: updateErr.message });
    return;
  }

  await client.from('rental_request_events').insert({
    request_id: existing.id,
    actor_id: req.userId,
    event_type: `status_${nextStatus}`,
    old_status: existing.status,
    new_status: nextStatus,
    note: typedNote || (canSetOwnerResponse ? responseNote : null) || null,
  });

  const notifyUserId = isOwner
    ? existing.seeker_id
    : existing.owner_id || existing.seeker_id;
  if (notifyUserId) {
    const notePreview = typedNote ? ` Note: "${typedNote.slice(0, 140)}"` : '';
    await client.from('notifications').insert({
      user_id: notifyUserId,
      title: `Rental Request ${nextStatus.charAt(0).toUpperCase() + nextStatus.slice(1)}`,
      body: `Request for "${existing.listing?.title || 'Land'}" is now ${nextStatus}.${notePreview}`,
      type: 'rental_status',
      link_path: nextStatus === 'accepted' ? '/agreements' : '/rent-requests',
    });
  }

  await client.from('activity_logs').insert({
    user_id: req.userId,
    action_type: `rental_request_${nextStatus}`,
    entity_type: 'rental_request',
    entity_id: existing.id,
    details_json: {
      title: existing.listing?.title || 'Land',
      previous_status: existing.status,
      new_status: nextStatus,
      owner_response_note: canSetOwnerResponse ? responseNote || null : null,
      note: typedNote || null,
      is_demo: isDemoRequest,
    },
  });

  res.json({ request: updated });
});

export default router;
