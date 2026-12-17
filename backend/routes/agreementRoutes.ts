import { Router } from 'express';
import {
  classifyGeminiError,
  createGeminiInteractionWithFallback,
  isGeminiConfigured,
} from '../config/gemini.ts';
import { getPrivilegedOrUserClient } from '../config/supabase.ts';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.ts';
import { aiApiLimiter } from '../middleware/rateLimit.ts';
import { LANGUAGE_NAMES } from '../services/aiGuruService.ts';
import { normalizeAgreementStatus } from '../utils/listingMetrics.ts';
import {
  generateAgreementSchema,
  generateModalTermsSchema,
  saveAgreementSchema,
} from '../validators/schemas.ts';

const router = Router();

const AGREEMENT_LEGAL_NOTICE =
  'This agreement is a generated rental document. Both parties must review the terms and sign the printed agreement. Applicable legal formalities must be completed separately.';

function normalizeAgreementRow<T extends Record<string, unknown>>(row: T): Record<string, unknown> {
  const contentJson =
    row.content_json && typeof row.content_json === 'object'
      ? (row.content_json as Record<string, unknown>)
      : {};
  return {
    ...row,
    status: normalizeAgreementStatus({
      status: row.status as string | null | undefined,
      content_json: contentJson,
    }),
    owner_contact:
      (typeof row.owner_contact === 'string' && row.owner_contact.trim()) ||
      (typeof contentJson.owner_contact === 'string' && contentJson.owner_contact.trim()) ||
      null,
    seeker_contact:
      (typeof row.seeker_contact === 'string' && row.seeker_contact.trim()) ||
      (typeof contentJson.seeker_contact === 'string' && contentJson.seeker_contact.trim()) ||
      null,
    owner_accepted: false,
    owner_accepted_at: null,
    seeker_accepted: false,
    seeker_accepted_at: null,
  };
}

// List Digital Agreements for the authenticated user (or all for admin)
router.get('/', requireAuth, async (req: AuthenticatedRequest, res) => {
  const client = getPrivilegedOrUserClient(req.accessToken);
  if (!client || !req.userId) {
    res.status(503).json({ error: 'Database unavailable.' });
    return;
  }

  const buildListQuery = (includeCreatedBy: boolean) => {
    let q = client
      .from('digital_agreements')
      .select(
        `*,
         listing:land_listings(id, title, owner_name, contact_number, full_address, state_name, district_name, city_village, land_area, area_unit, land_type, is_demo),
         owner:profiles!digital_agreements_owner_id_fkey(id, full_name, email, phone),
         seeker:profiles!digital_agreements_seeker_id_fkey(id, full_name, email, phone),
         versions:agreement_versions(id, version_number, change_note, created_at)`
      )
      .order('updated_at', { ascending: false });

    if (req.profile?.role !== 'admin') {
      q = includeCreatedBy
        ? q.or(`created_by.eq.${req.userId},owner_id.eq.${req.userId},seeker_id.eq.${req.userId}`)
        : q.or(`owner_id.eq.${req.userId},seeker_id.eq.${req.userId}`);
    }
    return q;
  };

  let { data, error } = await buildListQuery(true);
  if (error?.message?.includes('created_by')) {
    const fallback = await buildListQuery(false);
    data = fallback.data;
    error = fallback.error;
  }
  if (error) {
    res.status(500).json({ error: error.message });
    return;
  }

  const agreements = ((data || []) as unknown as Record<string, unknown>[]).map(
    normalizeAgreementRow
  );
  res.json({ agreements });
});

// Generate Digital Agreement Document with Gemini AI using real owner, seeker, land & request records
router.post('/generate', requireAuth, aiApiLimiter, async (req: AuthenticatedRequest, res) => {
  const parsed = generateAgreementSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid agreement parameters.', details: parsed.error.flatten() });
    return;
  }

  if (!isGeminiConfigured()) {
    res.status(503).json({
      error:
        'AI agreement drafting is currently unavailable. Please use the Insert Standard Template button to create your agreement.',
    });
    return;
  }

  const client = getPrivilegedOrUserClient(req.accessToken);
  if (!client || !req.userId) {
    res.status(503).json({ error: 'Database unavailable.' });
    return;
  }

  const { data: requestRow, error: reqErr } = await client
    .from('rental_requests')
    .select(
      `*,
       listing:land_listings(*),
       owner:profiles!rental_requests_owner_id_fkey(id, full_name, email, phone),
       seeker:profiles!rental_requests_seeker_id_fkey(id, full_name, email, phone)`
    )
    .eq('id', parsed.data.request_id)
    .maybeSingle();

  if (reqErr || !requestRow) {
    res.status(404).json({ error: 'Rental request not found.' });
    return;
  }

  if (
    requestRow.owner_id !== req.userId &&
    requestRow.seeker_id !== req.userId &&
    req.profile?.role !== 'admin'
  ) {
    res.status(403).json({ error: 'Only the landowner or seeker can draft this agreement.' });
    return;
  }

  const agreementCode = `BHOOMI-AGR-${Date.now().toString(36).toUpperCase()}`;
  const targetLang = LANGUAGE_NAMES[parsed.data.language] || 'English';

  const realContext = {
    agreementCode,
    dateOfAgreement: new Date().toISOString().slice(0, 10),
    landowner: {
      name: requestRow.listing?.owner_name || requestRow.owner?.full_name || 'Not Provided',
      email: requestRow.listing?.email || requestRow.owner?.email || 'Not Provided',
      phone: requestRow.listing?.contact_number || requestRow.owner?.phone || 'Not Provided',
    },
    landSeeker: {
      name: requestRow.seeker?.full_name || 'Not Provided',
      email: requestRow.seeker?.email || 'Not Provided',
      phone: requestRow.seeker?.phone || 'Not Provided',
    },
    landDetails: {
      title: requestRow.listing?.title,
      address: `${requestRow.listing?.full_address}, ${requestRow.listing?.city_village}, ${requestRow.listing?.district_name}, ${requestRow.listing?.state_name}`,
      landType: requestRow.listing?.land_type,
      area: `${requestRow.listing?.land_area} ${requestRow.listing?.area_unit}`,
      waterAvailability: requestRow.listing?.water_availability,
      waterSource: requestRow.listing?.water_source || 'None specified',
      electricityAvailability: requestRow.listing?.electricity_availability,
    },
    rentalTerms: {
      rentalAmountINR: requestRow.listing?.rental_price,
      paymentFrequency: requestRow.listing?.payment_frequency,
      securityDepositINR: parsed.data.security_deposit,
      startDate: requestRow.proposed_start_date,
      endDate: parsed.data.end_date,
      intendedUsage: requestRow.intended_purpose,
      proposedDuration: requestRow.proposed_duration,
      specialTerms: parsed.data.special_terms || 'Standard agricultural/commercial care terms.',
    },
  };

  try {
    const { interaction, modelUsed } = await createGeminiInteractionWithFallback({
      label: 'Agreements /generate',
      maxRetries: 3,
      params: {
        input: JSON.stringify(realContext, null, 2),
        system_instruction: `Draft a clear, structured Land Rental Agreement document in ${targetLang} using ONLY the exact factual details provided in JSON.
Requirements:
- NEVER invent Aadhaar numbers, PAN numbers, survey numbers, witness names, or missing personal details; leave bracketed placeholders like [Survey Number / To be filled] if not provided.
- Do NOT mention online acceptance, electronic signatures, or ownership document uploads.
- Include clear sections: Agreement ID & Date, Parties (Landowner & Land Seeker with contact numbers), Property Description, Rental Amount & Payment Frequency, Security Deposit, Lease Duration (Start & End Dates), Intended Land Usage, Responsibilities of Owner & Seeker, General Terms & Conditions, Termination & Notice Conditions, and Printed Signature Block (Landowner, Land Seeker, Witness 1, Witness 2).
- End with this notice: "${AGREEMENT_LEGAL_NOTICE}"`,
        store: false,
        generation_config: { thinking_level: 'low' },
      },
    });

    const draftText = interaction.output_text?.trim() || '';
    res.json({
      agreementCode,
      draftText,
      modelUsed,
      context: realContext,
    });
  } catch (err) {
    const info = classifyGeminiError(err);
    console.warn(`[Agreements] /generate AI unavailable (${info.summary}).`);
    res.status(info.httpStatusForClient).json({
      error: info.userMessage,
      code: info.code,
    });
  }
});

// Generate Terms & Conditions for Digital Agreement Modal with Gemini AI
router.post('/generate-terms', requireAuth, aiApiLimiter, async (req: AuthenticatedRequest, res) => {
  const parsed = generateModalTermsSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please fill Owner Name, Seeker Name, Dates, and Rental Price.', details: parsed.error.flatten() });
    return;
  }

  if (!isGeminiConfigured()) {
    res.status(503).json({
      error:
        'AI agreement generation is currently unavailable. Please click Insert Standard Template to fill ready-to-edit terms.',
    });
    return;
  }

  const targetLang = LANGUAGE_NAMES[parsed.data.language] || 'English';
  const contextPayload = {
    platform: 'Bhoomi – Land Rental Application',
    isDemoAgreement: Boolean(parsed.data.is_demo),
    landTitle: parsed.data.land_title,
    landType: parsed.data.land_type || 'Not specified',
    landArea: parsed.data.land_area || 'As listed',
    landAddress: parsed.data.land_address || 'As listed',
    intendedUsage: parsed.data.intended_usage,
    ownerName: parsed.data.owner_name,
    ownerContact: parsed.data.owner_contact || 'Not provided',
    seekerName: parsed.data.seeker_name,
    seekerContact: parsed.data.seeker_contact || 'Not provided',
    startDate: parsed.data.start_date,
    endDate: parsed.data.end_date,
    duration: parsed.data.duration_text || `${parsed.data.start_date} to ${parsed.data.end_date}`,
    rentalPriceINR: parsed.data.rental_price,
    paymentFrequency: parsed.data.payment_frequency,
    securityDepositINR: parsed.data.security_deposit,
    existingClausesEnteredByUser: {
      paymentTerms: parsed.data.payment_terms || undefined,
      ownerResponsibilities: parsed.data.owner_responsibilities || undefined,
      seekerResponsibilities: parsed.data.seeker_responsibilities || undefined,
      maintenanceTerms: parsed.data.maintenance_terms || undefined,
      waterAndElectricityCharges: parsed.data.utility_terms || undefined,
      permittedUsage: parsed.data.permitted_usage || undefined,
      terminationAndNotice: parsed.data.termination_terms || undefined,
      additionalTerms: parsed.data.additional_terms || undefined,
    },
  };

  try {
    const { interaction, modelUsed } = await createGeminiInteractionWithFallback({
      label: 'Agreements /generate-terms',
      maxRetries: 3,
      params: {
        input: JSON.stringify(contextPayload, null, 2),
        system_instruction: `Draft clear, well-structured Land Rental Agreement Terms & Conditions in ${targetLang} using ONLY the factual fields provided in JSON.
Requirements:
- NEVER invent Aadhaar numbers, PAN numbers, survey numbers, or witness details.
- Do NOT mention online acceptance, electronic signatures, or ownership document uploads.
- If isDemoAgreement is true, begin prominently with "DEMO – NOT A LEGAL AGREEMENT (Sample Demonstration Document)".
- Cover clearly numbered sections:
  1. Parties & Property Details
  2. Lease Duration, Rent Amount & Payment Terms
  3. Security Deposit & Refund Conditions
  4. Permitted Land Usage
  5. Landowner Responsibilities
  6. Land Seeker Responsibilities & Land Maintenance
  7. Water & Electricity Charges
  8. Notice Period, Termination & Dispute Resolution
  9. Additional Terms (if provided)
- Respect and incorporate any custom clause details provided in existingClausesEnteredByUser.
- End with this notice: "${AGREEMENT_LEGAL_NOTICE}"`,
        store: false,
        generation_config: { thinking_level: 'low' },
      },
    });

    const termsText = interaction.output_text?.trim() || '';
    res.json({ termsText, modelUsed });
  } catch (err) {
    const info = classifyGeminiError(err);
    console.warn(`[Agreements] /generate-terms AI unavailable (${info.summary}).`);
    res.status(info.httpStatusForClient).json({
      error: info.userMessage,
      code: info.code,
    });
  }
});

// Save New Digital Agreement (Draft or Created — no online acceptance)
router.post('/', requireAuth, async (req: AuthenticatedRequest, res) => {
  const parsed = saveAgreementSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid agreement payload.', details: parsed.error.flatten() });
    return;
  }

  const client = getPrivilegedOrUserClient(req.accessToken);
  if (!client || !req.userId) {
    res.status(503).json({ error: 'Database unavailable.' });
    return;
  }

  if (parsed.data.end_date < parsed.data.start_date) {
    res.status(400).json({ error: 'End date cannot be earlier than start date.' });
    return;
  }

  const isAdmin = req.profile?.role === 'admin';
  let resolvedRequestId: string | null = parsed.data.request_id ?? null;
  let resolvedListingId: string | null = parsed.data.listing_id ?? null;
  let resolvedOwnerId: string | null = null;
  let resolvedSeekerId: string | null = null;
  let isDemo = false;

  if (resolvedRequestId) {
    const { data: reqRow } = await client
      .from('rental_requests')
      .select('id, listing_id, owner_id, seeker_id, is_demo, listing:land_listings(is_demo)')
      .eq('id', resolvedRequestId)
      .maybeSingle();

    if (!reqRow) {
      res.status(404).json({ error: 'Linked rental request not found.' });
      return;
    }
    if (reqRow.owner_id !== req.userId && reqRow.seeker_id !== req.userId && !isAdmin) {
      res.status(403).json({ error: 'Unauthorized to create an agreement for this rental request.' });
      return;
    }
    const listingRel = reqRow.listing as unknown as { is_demo?: boolean } | null;
    isDemo = Boolean(reqRow.is_demo || listingRel?.is_demo || !reqRow.owner_id);
    resolvedListingId = reqRow.listing_id;
    resolvedOwnerId = isDemo ? null : reqRow.owner_id;
    resolvedSeekerId = reqRow.seeker_id;
  } else if (resolvedListingId) {
    const { data: listingRow } = await client
      .from('land_listings')
      .select('id, owner_id, is_demo')
      .eq('id', resolvedListingId)
      .maybeSingle();

    if (!listingRow) {
      res.status(404).json({ error: 'Linked land listing not found.' });
      return;
    }
    isDemo = Boolean(listingRow.is_demo || !listingRow.owner_id);
    if (isDemo) {
      resolvedOwnerId = null;
      resolvedSeekerId = req.userId;
    } else if (listingRow.owner_id === req.userId) {
      resolvedOwnerId = req.userId;
      resolvedSeekerId = parsed.data.seeker_id || null;
    } else {
      resolvedOwnerId = listingRow.owner_id;
      resolvedSeekerId = req.userId;
    }
  } else {
    isDemo = Boolean(parsed.data.is_demo);
    resolvedRequestId = null;
    resolvedListingId = null;
    resolvedOwnerId = parsed.data.owner_id === req.userId ? req.userId : null;
    resolvedSeekerId = parsed.data.seeker_id === req.userId ? req.userId : null;
  }

  const requestedStatus: 'draft' | 'created' = parsed.data.status === 'draft' ? 'draft' : 'created';
  const agreementCode = `${isDemo ? 'DEMO-BHM' : 'BHM'}-${Date.now().toString(36).toUpperCase()}`;

  const ownerContact =
    parsed.data.owner_contact?.trim() ||
    (typeof parsed.data.content_json?.owner_contact === 'string'
      ? parsed.data.content_json.owner_contact.trim()
      : '') ||
    null;
  const seekerContact =
    parsed.data.seeker_contact?.trim() ||
    (typeof parsed.data.content_json?.seeker_contact === 'string'
      ? parsed.data.content_json.seeker_contact.trim()
      : '') ||
    null;

  const contentJson: Record<string, unknown> = {
    ...parsed.data.content_json,
    document_status: requestedStatus,
    owner_name: parsed.data.owner_name ?? (parsed.data.content_json?.owner_name as string | undefined) ?? null,
    seeker_name: parsed.data.seeker_name ?? (parsed.data.content_json?.seeker_name as string | undefined) ?? null,
    owner_contact: ownerContact,
    seeker_contact: seekerContact,
    land_title: parsed.data.land_title ?? (parsed.data.content_json?.land_title as string | undefined) ?? null,
    land_address: parsed.data.land_address ?? (parsed.data.content_json?.land_address as string | undefined) ?? null,
    land_type: parsed.data.land_type ?? (parsed.data.content_json?.land_type as string | undefined) ?? null,
    land_area: parsed.data.land_area ?? (parsed.data.content_json?.land_area as string | undefined) ?? null,
    is_demo: isDemo,
    is_standalone: !resolvedRequestId,
  };

  const payload: Record<string, unknown> = {
    agreement_code: agreementCode,
    request_id: resolvedRequestId,
    listing_id: resolvedListingId,
    owner_id: resolvedOwnerId,
    seeker_id: resolvedSeekerId,
    rental_amount: parsed.data.rental_amount,
    payment_frequency: parsed.data.payment_frequency,
    security_deposit: parsed.data.security_deposit,
    start_date: parsed.data.start_date,
    end_date: parsed.data.end_date,
    duration_text: parsed.data.duration_text || null,
    intended_usage: parsed.data.intended_usage,
    language: parsed.data.language,
    draft_text: parsed.data.draft_text,
    content_json: contentJson,
    status: requestedStatus,
    owner_accepted: false,
    owner_accepted_at: null,
    seeker_accepted: false,
    seeker_accepted_at: null,
    is_demo: isDemo,
    version: 1,
    created_by: req.userId,
    owner_name: parsed.data.owner_name || null,
    seeker_name: parsed.data.seeker_name || null,
    owner_contact: ownerContact,
    seeker_contact: seekerContact,
    land_title: parsed.data.land_title || null,
    land_address: parsed.data.land_address || null,
    land_type: parsed.data.land_type || null,
    land_area: parsed.data.land_area || null,
  };

  let agreement: Record<string, unknown> | null = null;
  let error: { message?: string } | null = null;

  for (let attempt = 0; attempt < 4; attempt++) {
    const attemptRes = await client
      .from('digital_agreements')
      .insert(payload)
      .select()
      .single();
    agreement = attemptRes.data as Record<string, unknown> | null;
    error = attemptRes.error;
    if (!error) break;

    const msg = error.message || '';
    let retry = false;
    if (/owner_contact|seeker_contact/i.test(msg)) {
      delete payload.owner_contact;
      delete payload.seeker_contact;
      retry = true;
    }
    if (/digital_agreements_status_check|check constraint/i.test(msg) && payload.status !== 'draft') {
      // Pre-005 CHECK constraint fallback (never write pending_acceptance)
      payload.status = 'draft';
      retry = true;
    }
    if (/created_by|owner_name|seeker_name|land_title/i.test(msg)) {
      if (resolvedRequestId && resolvedListingId && resolvedSeekerId) {
        delete payload.created_by;
        delete payload.owner_name;
        delete payload.seeker_name;
        delete payload.land_title;
        delete payload.land_address;
        delete payload.land_type;
        delete payload.land_area;
        retry = true;
      } else {
        res.status(400).json({
          error:
            'Standalone digital agreements require applying migration 004_bhoomi_master_updates.sql in Supabase first.',
        });
        return;
      }
    }
    if (!retry) break;
  }

  if (error || !agreement) {
    const msg = error?.message || 'Failed to save agreement.';
    if (/null value in column "(request_id|listing_id|seeker_id)"/i.test(msg)) {
      res.status(400).json({
        error:
          'Standalone digital agreements require applying migration 004_bhoomi_master_updates.sql in Supabase first.',
      });
      return;
    }
    res.status(400).json({ error: msg });
    return;
  }

  await client.from('agreement_versions').insert({
    agreement_id: agreement.id,
    version_number: 1,
    content_json: contentJson,
    draft_text: parsed.data.draft_text,
    edited_by: req.userId,
    change_note:
      parsed.data.change_note ||
      (requestedStatus === 'draft' ? 'Draft saved' : 'Agreement created'),
  });

  await client.from('activity_logs').insert({
    user_id: req.userId,
    action_type: 'agreement_created',
    entity_type: 'digital_agreement',
    entity_id: agreement.id,
    details_json: {
      agreement_code: agreementCode,
      status: requestedStatus,
      land_title: parsed.data.land_title || null,
      intended_usage: parsed.data.intended_usage,
      rental_amount: parsed.data.rental_amount,
      is_demo: isDemo,
      is_standalone: !resolvedRequestId,
    },
  });

  res.status(201).json({ agreement: normalizeAgreementRow(agreement) });
});

// Edit Agreement & Create New Version (Draft or Created — no online acceptance)
router.patch('/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
  const client = getPrivilegedOrUserClient(req.accessToken);
  if (!client || !req.userId) {
    res.status(503).json({ error: 'Database unavailable.' });
    return;
  }

  const { data: existing } = await client
    .from('digital_agreements')
    .select('*')
    .eq('id', req.params.id)
    .maybeSingle();

  if (!existing) {
    res.status(404).json({ error: 'Agreement not found.' });
    return;
  }

  if (
    existing.created_by !== req.userId &&
    existing.owner_id !== req.userId &&
    existing.seeker_id !== req.userId &&
    req.profile?.role !== 'admin'
  ) {
    res.status(403).json({ error: 'Unauthorized to edit this agreement.' });
    return;
  }

  const draftText = typeof req.body?.draft_text === 'string' ? req.body.draft_text.trim() : '';
  if (draftText.length < 20) {
    res.status(400).json({ error: 'Agreement text is required.' });
    return;
  }

  const nextStart =
    typeof req.body?.start_date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.body.start_date)
      ? req.body.start_date
      : existing.start_date;
  const nextEnd =
    typeof req.body?.end_date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.body.end_date)
      ? req.body.end_date
      : existing.end_date;
  if (nextEnd < nextStart) {
    res.status(400).json({ error: 'End date cannot be earlier than start date.' });
    return;
  }

  const nextStatus: 'draft' | 'created' =
    req.body?.status === 'draft'
      ? 'draft'
      : req.body?.status === 'created'
      ? 'created'
      : normalizeAgreementStatus(existing);

  const nextVersion = Number(existing.version || 1) + 1;
  const baseContent =
    req.body?.content_json && typeof req.body.content_json === 'object'
      ? { ...(req.body.content_json as Record<string, unknown>) }
      : { ...((existing.content_json as Record<string, unknown>) || {}) };

  const ownerContact =
    typeof req.body?.owner_contact === 'string'
      ? req.body.owner_contact.trim() || null
      : (baseContent.owner_contact as string | null) ?? existing.owner_contact ?? null;
  const seekerContact =
    typeof req.body?.seeker_contact === 'string'
      ? req.body.seeker_contact.trim() || null
      : (baseContent.seeker_contact as string | null) ?? existing.seeker_contact ?? null;

  const updatedContentJson: Record<string, unknown> = {
    ...baseContent,
    document_status: nextStatus,
    owner_contact: ownerContact,
    seeker_contact: seekerContact,
  };

  const updates: Record<string, unknown> = {
    draft_text: draftText,
    content_json: updatedContentJson,
    version: nextVersion,
    owner_accepted: false,
    owner_accepted_at: null,
    seeker_accepted: false,
    seeker_accepted_at: null,
    status: nextStatus,
    start_date: nextStart,
    end_date: nextEnd,
    owner_contact: ownerContact,
    seeker_contact: seekerContact,
  };

  if (typeof req.body?.rental_amount === 'number' && req.body.rental_amount >= 0) {
    updates.rental_amount = req.body.rental_amount;
  }
  if (typeof req.body?.security_deposit === 'number' && req.body.security_deposit >= 0) {
    updates.security_deposit = req.body.security_deposit;
  }
  if (typeof req.body?.duration_text === 'string') {
    updates.duration_text = req.body.duration_text.trim();
  }
  if (typeof req.body?.language === 'string') {
    updates.language = req.body.language;
  }
  if (typeof req.body?.payment_frequency === 'string' && req.body.payment_frequency.trim()) {
    updates.payment_frequency = req.body.payment_frequency.trim().slice(0, 40);
  }
  if (typeof req.body?.intended_usage === 'string' && req.body.intended_usage.trim()) {
    updates.intended_usage = req.body.intended_usage.trim().slice(0, 160);
  }

  for (const key of ['owner_name', 'seeker_name', 'land_title', 'land_address', 'land_type', 'land_area'] as const) {
    if (typeof req.body?.[key] === 'string') {
      updates[key] = req.body[key].trim() || null;
    }
  }

  let updated: Record<string, unknown> | null = null;
  let error: { message?: string } | null = null;

  for (let attempt = 0; attempt < 4; attempt++) {
    const attemptRes = await client
      .from('digital_agreements')
      .update(updates)
      .eq('id', existing.id)
      .select()
      .single();
    updated = attemptRes.data as Record<string, unknown> | null;
    error = attemptRes.error;
    if (!error) break;

    const msg = error.message || '';
    let retry = false;
    if (/owner_contact|seeker_contact/i.test(msg)) {
      delete updates.owner_contact;
      delete updates.seeker_contact;
      retry = true;
    }
    if (/digital_agreements_status_check|check constraint/i.test(msg) && updates.status !== 'draft') {
      updates.status = 'draft';
      retry = true;
    }
    if (/owner_name|seeker_name|land_title/i.test(msg)) {
      delete updates.owner_name;
      delete updates.seeker_name;
      delete updates.land_title;
      delete updates.land_address;
      delete updates.land_type;
      delete updates.land_area;
      retry = true;
    }
    if (!retry) break;
  }

  if (error || !updated) {
    res.status(400).json({ error: error?.message || 'Failed to update agreement.' });
    return;
  }

  await client.from('agreement_versions').insert({
    agreement_id: existing.id,
    version_number: nextVersion,
    content_json: updatedContentJson,
    draft_text: draftText,
    edited_by: req.userId,
    change_note: typeof req.body?.change_note === 'string' ? req.body.change_note : 'Edited agreement',
  });

  await client.from('activity_logs').insert({
    user_id: req.userId,
    action_type: 'agreement_updated',
    entity_type: 'digital_agreement',
    entity_id: existing.id,
    details_json: {
      agreement_code: existing.agreement_code,
      version: nextVersion,
      status: nextStatus,
    },
  });

  res.json({ agreement: normalizeAgreementRow(updated) });
});

// Retired: Online agreement acceptance & electronic signatures removed
router.post('/:id/respond', requireAuth, (_req, res) => {
  res.status(410).json({
    error:
      'Online agreement acceptance has been removed. Download, print, and sign the agreement offline.',
  });
});

export default router;
