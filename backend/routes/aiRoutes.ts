import { Router } from 'express';
import {
  getAnonClient,
  getPrivilegedOrUserClient,
  isSupabaseConfigured,
} from '../config/supabase.ts';
import { isGeminiConfigured } from '../config/gemini.ts';
import {
  optionalAuth,
  requireAuth,
  type AuthenticatedRequest,
} from '../middleware/auth.ts';
import { aiApiLimiter } from '../middleware/rateLimit.ts';
import {
  FALLBACK_NOTICE,
  buildFallbackReply,
  classifyGeminiError,
  detectPreferredResponseLanguage,
  extractStructuredIntent,
  generateGroundedResponse,
  hasAnySearchFilter,
  mapRowToRecommendedListing,
  parseIntentFallback,
  queryMatchingListings,
  sanitizeGeminiError,
  type ChatHistoryItem,
  type RecommendedListing,
  type StructuredIntent,
} from '../services/aiGuruService.ts';
import { aiChatSchema } from '../validators/schemas.ts';

const router = Router();

// Send message (text or voice transcript) to Bhoomi AI Guru
router.post('/chat', optionalAuth, aiApiLimiter, async (req: AuthenticatedRequest, res) => {
  const parsed = aiChatSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter a valid message.', details: parsed.error.flatten() });
    return;
  }

  const { message, language, conversation_id, is_voice, voice_transcript, history } = parsed.data;
  const responseLanguage = detectPreferredResponseLanguage(message, language);

  const dbClient = isSupabaseConfigured()
    ? req.accessToken
      ? getPrivilegedOrUserClient(req.accessToken)
      : getAnonClient()
    : null;

  try {
    // Load conversation history: authenticated users use DB history, guests use recent client history
    let activeConversationId = conversation_id || null;
    let priorHistory: ChatHistoryItem[] = [];

    if (req.userId && dbClient && activeConversationId) {
      const { data: conv } = await dbClient
        .from('ai_conversations')
        .select('id, user_id')
        .eq('id', activeConversationId)
        .eq('user_id', req.userId)
        .maybeSingle();

      if (conv) {
        const { data: msgs } = await dbClient
          .from('ai_messages')
          .select('role, content')
          .eq('conversation_id', conv.id)
          .order('created_at', { ascending: false })
          .limit(10);
        priorHistory = (msgs || []).reverse();
      } else {
        activeConversationId = null;
      }
    } else if (Array.isArray(history) && history.length > 0) {
      priorHistory = history.slice(-10).map((m) => ({ role: m.role, content: m.content }));
    }

    let structuredIntent: StructuredIntent = { intent: 'general', missingClarifications: [] };
    let recommendedListings: RecommendedListing[] = [];
    let totalMatches = 0;
    let dbConfigured = isSupabaseConfigured();
    let filterSummary: Record<string, unknown> = {};
    let reply = '';
    let usedFallback = false;
    let fallbackNotice: string | null = null;
    let modelUsed = 'database-fallback';
    let usedFallbackModel = false;

    const runDatabaseSearchIfNeeded = async (intentObj: StructuredIntent) => {
      if (intentObj.intent === 'land_search' || hasAnySearchFilter(intentObj)) {
        const result = await queryMatchingListings(dbClient, intentObj);
        recommendedListings = result.listings;
        totalMatches = result.totalMatches;
        dbConfigured = result.dbConfigured;
        filterSummary = result.filterSummary;
      } else {
        recommendedListings = [];
        totalMatches = 0;
        filterSummary = {};
      }
    };

    const runDatabaseFallback = async (reasonNotice: string) => {
      usedFallback = true;
      fallbackNotice = reasonNotice;
      modelUsed = 'database-fallback';
      structuredIntent = parseIntentFallback(message, priorHistory);
      await runDatabaseSearchIfNeeded(structuredIntent);
      reply = buildFallbackReply({
        userMessage: message,
        language: responseLanguage,
        structuredIntent,
        listings: recommendedListings,
        totalMatches,
        dbConfigured,
        filterSummary,
      });
    };

    if (!isGeminiConfigured()) {
      console.warn('[AI Guru] GEMINI_API_KEY is not configured; using direct database fallback.');
      await runDatabaseFallback(
        'AI service is not configured. Showing direct results from the Bhoomi database.'
      );
    } else {
      try {
        try {
          structuredIntent = await extractStructuredIntent(message, priorHistory);
        } catch (extractErr) {
          const extractInfo = classifyGeminiError(extractErr);
          if (extractInfo.isAuthError) {
            throw extractErr;
          }
          // Fall back to deterministic parser for structured filtering while still letting Gemini craft the reply.
          console.warn(
            `[AI Guru] Intent extraction fell back to deterministic parser (${extractInfo.summary}).`
          );
          structuredIntent = parseIntentFallback(message, priorHistory);
        }

        await runDatabaseSearchIfNeeded(structuredIntent);
        const generated = await generateGroundedResponse({
          userMessage: message,
          language: responseLanguage,
          structuredIntent,
          listings: recommendedListings,
          totalMatches,
          dbConfigured,
          filterSummary,
          conversationHistory: priorHistory,
        });
        reply = generated.text;
        modelUsed = generated.modelUsed;
        usedFallbackModel = generated.usedFallbackModel;
      } catch (geminiErr) {
        const info = classifyGeminiError(geminiErr);
        console.warn(`[AI Guru] Falling back to database results (${info.summary}).`);
        await runDatabaseFallback(info.aiGuruFallbackNotice || FALLBACK_NOTICE);
      }
    }

    // Persist conversation & messages for authenticated users
    if (req.userId && dbClient) {
      if (!activeConversationId) {
        const title = message.slice(0, 72) + (message.length > 72 ? '...' : '');
        const { data: newConv } = await dbClient
          .from('ai_conversations')
          .insert({
            user_id: req.userId,
            title,
            language: responseLanguage,
          })
          .select('id')
          .single();
        activeConversationId = newConv?.id || null;
      } else {
        await dbClient
          .from('ai_conversations')
          .update({ language: responseLanguage, updated_at: new Date().toISOString() })
          .eq('id', activeConversationId);
      }

      if (activeConversationId) {
        await dbClient.from('ai_messages').insert([
          {
            conversation_id: activeConversationId,
            user_id: req.userId,
            role: 'user',
            content: message,
            voice_transcript: is_voice ? voice_transcript || message : null,
            structured_intent: structuredIntent,
          },
          {
            conversation_id: activeConversationId,
            user_id: req.userId,
            role: 'assistant',
            content: reply,
            structured_intent: structuredIntent,
            recommended_listing_ids: recommendedListings.map((l) => l.id),
          },
        ]);

        try {
          await dbClient.from('activity_logs').insert({
            user_id: req.userId,
            action_type: is_voice ? 'ai_voice_used' : 'ai_chat_sent',
            entity_type: 'ai_conversation',
            entity_id: activeConversationId,
            details_json: {
              summary: message.slice(0, 120),
              language: responseLanguage,
              intent: structuredIntent.intent,
              is_voice: Boolean(is_voice),
              recommended_count: recommendedListings.length,
              used_fallback: usedFallback,
            },
          });
        } catch {
          // Non-blocking activity log
        }
      }
    }

    res.json({
      conversation_id: activeConversationId,
      reply,
      structured_intent: structuredIntent,
      recommended_listings: recommendedListings,
      language: responseLanguage,
      model_used: modelUsed,
      used_fallback_model: usedFallbackModel,
      used_fallback: usedFallback,
      fallback_notice: usedFallback ? fallbackNotice || FALLBACK_NOTICE : null,
    });
  } catch (err) {
    console.error('AI chat route unexpected error:', sanitizeGeminiError(err));
    res.status(500).json({
      error: 'Unable to process your request right now. Please try again in a moment.',
    });
  }
});

// List user's private AI conversations
router.get('/conversations', requireAuth, async (req: AuthenticatedRequest, res) => {
  const client = getPrivilegedOrUserClient(req.accessToken);
  if (!client || !req.userId) {
    res.status(503).json({ error: 'Database unavailable.' });
    return;
  }

  const { data, error } = await client
    .from('ai_conversations')
    .select('*')
    .eq('user_id', req.userId)
    .order('updated_at', { ascending: false });

  if (error) {
    res.status(500).json({ error: 'Unable to load conversations.' });
    return;
  }

  res.json({ conversations: data || [] });
});

// Get messages inside one conversation (hydrating recommended_listings)
router.get('/conversations/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
  const client = getPrivilegedOrUserClient(req.accessToken);
  if (!client || !req.userId) {
    res.status(503).json({ error: 'Database unavailable.' });
    return;
  }

  const { data: conv } = await client
    .from('ai_conversations')
    .select('*')
    .eq('id', req.params.id)
    .eq('user_id', req.userId)
    .maybeSingle();

  if (!conv) {
    res.status(404).json({ error: 'Conversation not found.' });
    return;
  }

  const { data: rawMessages, error } = await client
    .from('ai_messages')
    .select('*')
    .eq('conversation_id', conv.id)
    .eq('user_id', req.userId)
    .order('created_at', { ascending: true });

  if (error) {
    res.status(500).json({ error: 'Unable to load conversation messages.' });
    return;
  }

  const messages = (rawMessages || []) as Array<Record<string, unknown>>;
  const uniqueIds = Array.from(
    new Set(
      messages.flatMap((m) =>
        Array.isArray(m.recommended_listing_ids)
          ? (m.recommended_listing_ids as string[]).filter((id) => typeof id === 'string' && id.length > 0)
          : []
      )
    )
  );

  const listingMap = new Map<string, RecommendedListing>();
  if (uniqueIds.length > 0) {
    const fetchListings = async (includeBorewell: boolean, includeMedia: boolean) => {
      const cols = [
        'id, title, state_name, district_name, city_village, land_type, intended_usage',
        'land_area, area_unit, rental_price, payment_frequency, rental_duration, soil_type',
        'water_availability, water_source, electricity_availability, road_accessibility, additional_facilities',
        'status, average_rating, review_count, description, is_demo',
        includeBorewell ? 'borewell_available' : null,
        includeMedia ? 'land_media(public_url, media_type, sort_order)' : null,
      ]
        .filter(Boolean)
        .join(', ');
      return client.from('land_listings').select(cols).in('id', uniqueIds);
    };

    let includeBorewell = true;
    let includeMedia = true;
    let { data: listingRows, error: listErr } = await fetchListings(includeBorewell, includeMedia);
    for (let i = 0; i < 2 && listErr; i++) {
      const msg = listErr.message || '';
      if (msg.includes('borewell_available') && includeBorewell) includeBorewell = false;
      else if (msg.includes('land_media') && includeMedia) includeMedia = false;
      else break;
      const retry = await fetchListings(includeBorewell, includeMedia);
      listingRows = retry.data;
      listErr = retry.error;
    }

    if (listingRows) {
      for (const row of listingRows as unknown as Record<string, unknown>[]) {
        const mapped = mapRowToRecommendedListing(row);
        listingMap.set(mapped.id, mapped);
      }
    }
  }

  const hydrated = messages.map((m) => {
    const ids = Array.isArray(m.recommended_listing_ids)
      ? (m.recommended_listing_ids as string[])
      : [];
    return {
      ...m,
      recommended_listings: ids
        .map((id) => listingMap.get(id))
        .filter((item): item is RecommendedListing => Boolean(item)),
    };
  });

  res.json({ conversation: conv, messages: hydrated });
});

// Delete an AI conversation
router.delete('/conversations/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
  const client = getPrivilegedOrUserClient(req.accessToken);
  if (!client || !req.userId) {
    res.status(503).json({ error: 'Database unavailable.' });
    return;
  }

  const { error } = await client
    .from('ai_conversations')
    .delete()
    .eq('id', req.params.id)
    .eq('user_id', req.userId);

  if (error) {
    res.status(400).json({ error: 'Unable to delete conversation.' });
    return;
  }

  res.json({ deleted: true });
});

export default router;
