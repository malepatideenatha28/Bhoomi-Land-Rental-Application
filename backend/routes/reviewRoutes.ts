import { Router } from 'express';
import {
  getAdminClient,
  getAnonClient,
  getPrivilegedOrUserClient,
  isSupabaseConfigured,
} from '../config/supabase.ts';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.ts';
import { reviewCreateSchema } from '../validators/schemas.ts';

const router = Router();

router.get('/listing/:listingId', async (req, res) => {
  if (!isSupabaseConfigured()) {
    res.json({ reviews: [] });
    return;
  }

  const adminClient = getAdminClient();
  const anonClient = getAnonClient();
  const client = adminClient || anonClient;
  if (!client) {
    res.json({ reviews: [] });
    return;
  }

  const queryWithReviewer = () =>
    client
      .from('reviews')
      .select(
        `id, listing_id, rental_request_id, rating, feedback, land_experience, facility_feedback, created_at,
         reviewer:profiles!reviews_reviewer_id_fkey(full_name)`
      )
      .eq('listing_id', req.params.listingId)
      .eq('is_hidden', false)
      .order('created_at', { ascending: false });

  const queryWithoutReviewer = () =>
    client
      .from('reviews')
      .select(
        `id, listing_id, rental_request_id, rating, feedback, land_experience, facility_feedback, created_at`
      )
      .eq('listing_id', req.params.listingId)
      .eq('is_hidden', false)
      .order('created_at', { ascending: false });

  let result: { data: unknown[] | null; error: { message?: string } | null } = adminClient
    ? await queryWithReviewer()
    : await queryWithoutReviewer();

  if (result.error?.message?.includes('profiles')) {
    result = await queryWithoutReviewer();
  }

  if (result.error) {
    if (result.error.message?.includes('permission denied')) {
      res.json({ reviews: [] });
      return;
    }
    res.status(500).json({ error: result.error.message });
    return;
  }

  res.json({ reviews: result.data || [] });
});

router.post('/', requireAuth, async (req: AuthenticatedRequest, res) => {
  const parsed = reviewCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid review data.', details: parsed.error.flatten() });
    return;
  }

  const client = getPrivilegedOrUserClient(req.accessToken);
  if (!client || !req.userId) {
    res.status(503).json({ error: 'Database unavailable.' });
    return;
  }

  // Verify the rental request belongs to the reviewer and is completed
  const { data: rentalReq } = await client
    .from('rental_requests')
    .select('id, listing_id, seeker_id, status')
    .eq('id', parsed.data.rental_request_id)
    .maybeSingle();

  if (!rentalReq || rentalReq.seeker_id !== req.userId) {
    res.status(403).json({ error: 'You can only review lands you rented.' });
    return;
  }
  if (rentalReq.status !== 'completed') {
    res.status(400).json({ error: 'Reviews can only be submitted after rental completion.' });
    return;
  }

  const { data, error } = await client
    .from('reviews')
    .insert({
      listing_id: parsed.data.listing_id,
      rental_request_id: parsed.data.rental_request_id,
      reviewer_id: req.userId,
      rating: parsed.data.rating,
      feedback: parsed.data.feedback,
      land_experience: parsed.data.land_experience || null,
      facility_feedback: parsed.data.facility_feedback || null,
    })
    .select()
    .single();

  if (error) {
    if (error.code === '23505') {
      res.status(409).json({ error: 'You have already submitted a review for this rental transaction.' });
      return;
    }
    res.status(400).json({ error: error.message });
    return;
  }

  res.status(201).json({ review: data });
});

export default router;
