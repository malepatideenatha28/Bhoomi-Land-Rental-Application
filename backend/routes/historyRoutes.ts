import { Router } from 'express';
import { getPrivilegedOrUserClient } from '../config/supabase.ts';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.ts';
import { normalizeAgreementStatus } from '../utils/listingMetrics.ts';
import { historyLogSchema } from '../validators/schemas.ts';

const router = Router();

// Unified private user history endpoint
router.get('/', requireAuth, async (req: AuthenticatedRequest, res) => {
  const client = getPrivilegedOrUserClient(req.accessToken);
  if (!client || !req.userId) {
    res.status(503).json({ error: 'Database unavailable.' });
    return;
  }

  const [convRes, voiceRes, searchRes, activityRes, rentalRes, agreementRes] = await Promise.all([
    client
      .from('ai_conversations')
      .select('*')
      .eq('user_id', req.userId)
      .order('updated_at', { ascending: false })
      .limit(50),
    client
      .from('ai_messages')
      .select('id, conversation_id, content, voice_transcript, created_at')
      .eq('user_id', req.userId)
      .not('voice_transcript', 'is', null)
      .order('created_at', { ascending: false })
      .limit(50),
    client
      .from('search_history')
      .select('*')
      .eq('user_id', req.userId)
      .order('created_at', { ascending: false })
      .limit(50),
    client
      .from('activity_logs')
      .select('*')
      .eq('user_id', req.userId)
      .order('created_at', { ascending: false })
      .limit(120),
    client
      .from('rental_requests')
      .select(
        'id, listing_id, proposed_price, proposed_duration, intended_purpose, proposed_start_date, status, owner_response_note, is_demo, created_at, updated_at, listing:land_listings(title, district_name, state_name, is_demo)'
      )
      .or(`seeker_id.eq.${req.userId},owner_id.eq.${req.userId}`)
      .order('created_at', { ascending: false })
      .limit(50),
    client
      .from('digital_agreements')
      .select(
        'id, agreement_code, status, content_json, rental_amount, start_date, end_date, is_demo, land_title, owner_name, seeker_name, updated_at, listing:land_listings(title, is_demo)'
      )
      .or(`created_by.eq.${req.userId},owner_id.eq.${req.userId},seeker_id.eq.${req.userId}`)
      .order('updated_at', { ascending: false })
      .limit(50),
  ]);

  let agreementsData = agreementRes.data || [];
  if (agreementRes.error?.message && /created_by|land_title/i.test(agreementRes.error.message)) {
    const fb = await client
      .from('digital_agreements')
      .select(
        'id, agreement_code, status, content_json, rental_amount, start_date, end_date, is_demo, updated_at, listing:land_listings(title, is_demo)'
      )
      .or(`owner_id.eq.${req.userId},seeker_id.eq.${req.userId}`)
      .order('updated_at', { ascending: false })
      .limit(50);
    agreementsData = (fb.data || []) as typeof agreementsData;
  }

  const normalizedAgreements = agreementsData.map((a) => ({
    ...a,
    status: normalizeAgreementStatus({
      status: a.status,
      content_json: a.content_json as Record<string, unknown> | null,
    }),
  }));

  const activities = activityRes.data || [];
  const recentlyViewed = activities.filter((a) => a.action_type === 'land_viewed');

  res.json({
    aiConversations: convRes.data || [],
    voiceInteractions: voiceRes.data || [],
    searchHistory: searchRes.data || [],
    recentlyViewed,
    rentalRequests: rentalRes.data || [],
    agreements: normalizedAgreements,
    activityLogs: activities,
  });
});

// Log an authenticated user action (e.g. PDF downloaded, agreement previewed)
router.post('/log', requireAuth, async (req: AuthenticatedRequest, res) => {
  const parsed = historyLogSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid activity log payload.' });
    return;
  }

  const client = getPrivilegedOrUserClient(req.accessToken);
  if (!client || !req.userId) {
    res.status(503).json({ error: 'Database unavailable.' });
    return;
  }

  const { data, error } = await client
    .from('activity_logs')
    .insert({
      user_id: req.userId,
      action_type: parsed.data.action_type,
      entity_type: parsed.data.entity_type,
      entity_id: parsed.data.entity_id ?? null,
      details_json: parsed.data.details_json,
    })
    .select()
    .single();

  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }

  res.status(201).json({ log: data });
});

// Clear all private history for a specific tab or all clearable logs
router.delete('/clear/:type', requireAuth, async (req: AuthenticatedRequest, res) => {
  const client = getPrivilegedOrUserClient(req.accessToken);
  if (!client || !req.userId) {
    res.status(503).json({ error: 'Database unavailable.' });
    return;
  }

  const { type } = req.params;
  if (type === 'ai') {
    const { error } = await client.from('ai_conversations').delete().eq('user_id', req.userId);
    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }
  } else if (type === 'voice') {
    const { error } = await client
      .from('ai_messages')
      .update({ voice_transcript: null })
      .eq('user_id', req.userId)
      .not('voice_transcript', 'is', null);
    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }
  } else if (type === 'search') {
    const { error } = await client.from('search_history').delete().eq('user_id', req.userId);
    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }
  } else if (type === 'viewed') {
    const { error } = await client
      .from('activity_logs')
      .delete()
      .eq('user_id', req.userId)
      .eq('action_type', 'land_viewed');
    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }
  } else if (type === 'activity') {
    const { error } = await client.from('activity_logs').delete().eq('user_id', req.userId);
    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }
  } else if (type === 'all') {
    await Promise.all([
      client.from('ai_conversations').delete().eq('user_id', req.userId),
      client.from('search_history').delete().eq('user_id', req.userId),
      client.from('activity_logs').delete().eq('user_id', req.userId),
    ]);
  } else {
    res.status(400).json({ error: 'Unsupported history type for clearing.' });
    return;
  }

  res.json({ cleared: true, type });
});

// Delete a private history item
router.delete('/:type/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
  const client = getPrivilegedOrUserClient(req.accessToken);
  if (!client || !req.userId) {
    res.status(503).json({ error: 'Database unavailable.' });
    return;
  }

  const { type, id } = req.params;
  if (type === 'voice') {
    const { error } = await client
      .from('ai_messages')
      .update({ voice_transcript: null })
      .eq('id', id)
      .eq('user_id', req.userId);
    if (error) {
      res.status(400).json({ error: error.message });
      return;
    }
    res.json({ deleted: true });
    return;
  }

  let table: string | null = null;
  if (type === 'ai') table = 'ai_conversations';
  else if (type === 'search') table = 'search_history';
  else if (type === 'activity' || type === 'viewed') table = 'activity_logs';

  if (!table) {
    res.status(400).json({ error: 'Unsupported history type for deletion.' });
    return;
  }

  const { error } = await client
    .from(table)
    .delete()
    .eq('id', id)
    .eq('user_id', req.userId);

  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }

  res.json({ deleted: true });
});

// Notifications
router.get('/notifications', requireAuth, async (req: AuthenticatedRequest, res) => {
  const client = getPrivilegedOrUserClient(req.accessToken);
  if (!client || !req.userId) {
    res.status(503).json({ error: 'Database unavailable.' });
    return;
  }

  const { data, error } = await client
    .from('notifications')
    .select('*')
    .eq('user_id', req.userId)
    .order('created_at', { ascending: false })
    .limit(30);

  if (error) {
    res.status(500).json({ error: error.message });
    return;
  }

  res.json({ notifications: data || [] });
});

router.patch('/notifications/:id/read', requireAuth, async (req: AuthenticatedRequest, res) => {
  const client = getPrivilegedOrUserClient(req.accessToken);
  if (!client || !req.userId) {
    res.status(503).json({ error: 'Database unavailable.' });
    return;
  }

  const { error } = await client
    .from('notifications')
    .update({ is_read: true })
    .eq('id', req.params.id)
    .eq('user_id', req.userId);

  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }

  res.json({ read: true });
});

export default router;
