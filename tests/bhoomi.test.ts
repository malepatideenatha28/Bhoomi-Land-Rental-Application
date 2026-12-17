import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  findStateAndDistrict,
  getAllStates,
  getDistrictsByStateId,
} from '../backend/data/indiaLocations.ts';
import { classifyGeminiError } from '../backend/config/gemini.ts';
import { isValidRentalTransition } from '../backend/routes/rentalRoutes.ts';
import {
  detectPreferredResponseLanguage,
  parseIntentFallback,
} from '../backend/services/aiGuruService.ts';
import {
  hasBorewell,
  matchesSubtype,
  normalizeAgreementStatus,
  toAcres,
  toMonthlyPrice,
} from '../backend/utils/listingMetrics.ts';
import {
  aiChatSchema,
  authSignUpSchema,
  createListingSchema,
  generateModalTermsSchema,
  profileUpdateSchema,
  saveAgreementSchema,
} from '../backend/validators/schemas.ts';
import { createApp } from '../server.ts';

test('India locations dataset includes all 28 states and 8 union territories', () => {
  const states = getAllStates();
  assert.equal(states.length, 36);
  const apDistricts = getDistrictsByStateId('AP');
  assert.ok(apDistricts.some((d) => d.name === 'Guntur'));
  assert.ok(apDistricts.every((d) => d.stateId === 'AP'));
  assert.ok(!apDistricts.some((d) => d.name === 'Pune'));
});

test('Location matcher resolves state and district accurately', () => {
  const match = findStateAndDistrict('Andhra Pradesh', 'Guntur');
  assert.equal(match.state?.id, 'AP');
  assert.equal(match.district?.name, 'Guntur');
});

test('Validation blocks admin role assignment in public profile updates', () => {
  const bad = profileUpdateSchema.safeParse({
    full_name: 'Test User',
    phone: '9876543210',
    preferred_language: 'te',
    role: 'admin',
  });
  assert.equal(bad.success, false);
});

test('Listing, AI, and agreement modal schemas validate realistic payloads', () => {
  const listing = createListingSchema.safeParse({
    title: '2 Acre Paddy Land near Tenali Canal',
    owner_name: 'Ramesh Rao',
    contact_number: '+919876543210',
    email: 'owner@example.com',
    state_id: 'AP',
    state_name: 'Andhra Pradesh',
    district_id: 'AP-GUNTUR',
    district_name: 'Guntur',
    city_village: 'Tenali',
    full_address: 'Survey 42, Tenali Rural',
    land_type: 'agricultural',
    intended_usage: 'Paddy Cultivation',
    land_area: 2,
    area_unit: 'acres',
    rental_price: 28000,
    payment_frequency: 'yearly',
    rental_duration: '1 Year',
    water_availability: true,
    electricity_availability: true,
    description: 'Fertile alluvial soil with reliable canal irrigation.',
  });
  assert.equal(listing.success, true);

  const aiReq = aiChatSchema.safeParse({
    message: 'I want paddy land in Andhra Pradesh under 30000',
    language: 'te',
  });
  assert.equal(aiReq.success, true);

  const modalTerms = generateModalTermsSchema.safeParse({
    owner_name: 'Ramesh Rao',
    seeker_name: 'Suresh Kumar',
    start_date: '2026-06-01',
    end_date: '2027-05-31',
    rental_price: 28000,
    security_deposit: 10000,
    language: 'en',
  });
  assert.equal(modalTerms.success, true);
});

test('Express API protects admin and agreement generation routes and serves states/districts accurately', async () => {
  const app = createApp();
  const server = app.listen(0);
  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : 3099;
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    const health = await fetch(`${baseUrl}/api/health`).then((r) => r.json());
    assert.equal(health.status, 'ok');

    const statesRes = await fetch(`${baseUrl}/api/locations/states`).then((r) => r.json());
    assert.equal(statesRes.states.length, 36);

    const distRes = await fetch(`${baseUrl}/api/locations/districts/TG`).then((r) => r.json());
    assert.ok(distRes.districts.some((d: { name: string }) => d.name === 'Hyderabad'));

    const adminRes = await fetch(`${baseUrl}/api/admin/analytics`);
    assert.ok(adminRes.status === 401 || adminRes.status === 503);

    const termsRes = await fetch(`${baseUrl}/api/agreements/generate-terms`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        owner_name: 'Owner',
        seeker_name: 'Seeker',
        start_date: '2026-01-01',
        end_date: '2027-01-01',
      }),
    });
    assert.ok(termsRes.status === 401 || termsRes.status === 503);

    const cfgRes = await fetch(`${baseUrl}/api/auth/config`).then((r) => r.json());
    assert.equal(typeof cfgRes.supabaseUrl, 'string');
    assert.equal(typeof cfgRes.configured, 'boolean');

    const badSignup = await fetch(`${baseUrl}/api/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'not-an-email',
        password: '123',
        full_name: 'A',
        phone: '12',
      }),
    });
    assert.equal(badSignup.status, 400);

    const badLogin = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'bad', password: '' }),
    });
    assert.equal(badLogin.status, 400);

    const demoToggleRes = await fetch(`${baseUrl}/api/admin/demo/toggle`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabled: true }),
    });
    assert.ok(demoToggleRes.status === 401 || demoToggleRes.status === 503);
  } finally {
    server.close();
  }
});

test('Demo listings dataset contains exactly 100 valid listings (50 agricultural + 50 commercial) with unique keys, titles, and local images', async () => {
  const { DEMO_LISTINGS_SEED } = await import('../backend/data/demoListings.ts');
  assert.equal(DEMO_LISTINGS_SEED.length, 100);
  const agri = DEMO_LISTINGS_SEED.filter((d) => d.land_type === 'agricultural');
  const comm = DEMO_LISTINGS_SEED.filter((d) => d.land_type === 'commercial');
  assert.equal(agri.length, 50);
  assert.equal(comm.length, 50);

  const keys = new Set(DEMO_LISTINGS_SEED.map((d) => d.demo_key));
  const titles = new Set(DEMO_LISTINGS_SEED.map((d) => d.title));
  assert.equal(keys.size, 100);
  assert.equal(titles.size, 100);

  const states = new Set(DEMO_LISTINGS_SEED.map((d) => d.state_id));
  assert.ok(states.size >= 10);

  for (const item of DEMO_LISTINGS_SEED) {
    assert.ok(item.demo_key.startsWith('demo-bhoomi-'));
    assert.ok(item.image_url.startsWith('/src/assets/images/'));
    const imgPath = path.join(process.cwd(), item.image_url.replace(/^\//, ''));
    assert.ok(fs.existsSync(imgPath), `Missing image asset: ${item.image_url}`);
    const districts = getDistrictsByStateId(item.state_id);
    assert.ok(
      districts.some((d) => d.id === item.district_id),
      `Invalid district ${item.district_id} for state ${item.state_id}`
    );
  }
});

test('Unified signup schema makes role optional and rejects admin', () => {
  const ok = authSignUpSchema.safeParse({
    email: 'farmer@example.com',
    password: 'password123',
    full_name: 'Kiran Reddy',
    phone: '+919876543210',
    preferred_language: 'te',
  });
  assert.equal(ok.success, true);

  const withUser = authSignUpSchema.safeParse({
    email: 'farmer2@example.com',
    password: 'password123',
    full_name: 'Kiran Reddy',
    phone: '+919876543210',
    role: 'user',
  });
  assert.equal(withUser.success, true);

  const badAdmin = authSignUpSchema.safeParse({
    email: 'admin@example.com',
    password: 'password123',
    full_name: 'Bad Admin',
    phone: '+919876543210',
    role: 'admin',
  });
  assert.equal(badAdmin.success, false);
});

test('Standalone digital agreement schema allows null request, listing, owner, and seeker IDs', () => {
  const standalone = saveAgreementSchema.safeParse({
    request_id: null,
    listing_id: null,
    owner_id: null,
    seeker_id: null,
    owner_name: 'Ramesh Rao',
    seeker_name: 'Suresh Kumar',
    land_title: 'Survey 12/A Custom Farmland',
    land_address: 'Tenali, Guntur, Andhra Pradesh',
    land_type: 'agricultural',
    land_area: '2 acres',
    rental_amount: 30000,
    payment_frequency: 'yearly',
    security_deposit: 10000,
    start_date: '2026-06-01',
    end_date: '2027-05-31',
    intended_usage: 'Paddy Cultivation',
    language: 'en',
    draft_text: 'This is a standalone land rental agreement draft containing full agreed terms.',
    content_json: {},
  });
  assert.equal(standalone.success, true);
});

test('Rental request status transition guard permits only valid transitions', () => {
  assert.equal(isValidRentalTransition('pending', 'accepted'), true);
  assert.equal(isValidRentalTransition('pending', 'rejected'), true);
  assert.equal(isValidRentalTransition('pending', 'cancelled'), true);
  assert.equal(isValidRentalTransition('accepted', 'completed'), true);
  assert.equal(isValidRentalTransition('accepted', 'cancelled'), true);

  assert.equal(isValidRentalTransition('pending', 'completed'), false);
  assert.equal(isValidRentalTransition('accepted', 'rejected'), false);
  assert.equal(isValidRentalTransition('rejected', 'accepted'), false);
  assert.equal(isValidRentalTransition('cancelled', 'accepted'), false);
  assert.equal(isValidRentalTransition('completed', 'cancelled'), false);
});

test('Simplified agreement schema supports draft/created with contacts and rejects legacy acceptance statuses', () => {
  const base = {
    request_id: null,
    listing_id: null,
    owner_id: null,
    seeker_id: null,
    owner_name: 'Ramesh Rao',
    seeker_name: 'Suresh Kumar',
    owner_contact: '+919876543210',
    seeker_contact: '+919123456789',
    land_title: 'Survey 12/A Custom Farmland',
    land_address: 'Tenali, Guntur, Andhra Pradesh',
    land_type: 'agricultural',
    land_area: '2 acres',
    rental_amount: 15000,
    payment_frequency: 'monthly',
    security_deposit: 30000,
    start_date: '2026-06-01',
    end_date: '2027-05-31',
    intended_usage: 'Paddy Cultivation',
    language: 'en',
    draft_text: 'This is a standalone land rental agreement draft containing full agreed terms.',
    content_json: {},
  };

  assert.equal(saveAgreementSchema.safeParse({ ...base, status: 'draft' }).success, true);
  assert.equal(saveAgreementSchema.safeParse({ ...base, status: 'created' }).success, true);
  const defaulted = saveAgreementSchema.parse(base);
  assert.equal(defaulted.status, 'created');
  assert.equal(saveAgreementSchema.safeParse({ ...base, status: 'pending_acceptance' }).success, false);
  assert.equal(saveAgreementSchema.safeParse({ ...base, status: 'accepted' }).success, false);
  assert.equal(saveAgreementSchema.safeParse({ ...base, status: 'rejected' }).success, false);
});

test('Listing metrics helpers normalize monthly prices, acres, borewell, subtypes, and agreement statuses', () => {
  assert.equal(toMonthlyPrice(25000, 'yearly'), 2083);
  assert.equal(toMonthlyPrice(60000, 'quarterly'), 20000);
  assert.equal(toMonthlyPrice(90000, 'half_yearly'), 15000);
  assert.equal(toMonthlyPrice(18000, 'monthly'), 18000);

  assert.ok(Math.abs(toAcres(2, 'hectares') - 4.9421) < 0.01);
  assert.equal(toAcres(100, 'cents'), 1);
  assert.equal(toAcres(5, 'acres'), 5);

  assert.equal(hasBorewell({ borewell_available: true }), true);
  assert.equal(hasBorewell({ water_source: '2 Borewells' }), true);
  assert.equal(hasBorewell({ water_source: 'Canal only' }), false);

  assert.equal(matchesSubtype({ intended_usage: 'Broiler Poultry Farm' }, 'poultry'), true);
  assert.equal(matchesSubtype({ title: 'Highway Godown & Cold Storage' }, 'warehouse'), true);
  assert.equal(matchesSubtype({ intended_usage: 'Retail Shop' }, 'poultry'), false);

  assert.equal(normalizeAgreementStatus({ status: 'draft' }), 'draft');
  assert.equal(normalizeAgreementStatus({ status: 'draft', content_json: { document_status: 'created' } }), 'created');
  assert.equal(normalizeAgreementStatus({ status: 'pending_acceptance' }), 'created');
  assert.equal(normalizeAgreementStatus({ status: 'accepted' }), 'created');
});

test('AI Guru fallback intent parser handles greetings, filters, Telugu, Roman Telugu, FAQs, and multi-turn merging', () => {
  assert.equal(parseIntentFallback('Hi').intent, 'greeting');
  assert.equal(parseIntentFallback('Hello').intent, 'greeting');

  const apAgri = parseIntentFallback('Find agricultural land in Andhra Pradesh.');
  assert.equal(apAgri.intent, 'land_search');
  assert.equal(apAgri.landType, 'agricultural');
  assert.equal(apAgri.state, 'Andhra Pradesh');

  const tsPoultry = parseIntentFallback('Find poultry farms in Telangana.');
  assert.equal(tsPoultry.intent, 'land_search');
  assert.equal(tsPoultry.subtype, 'poultry');
  assert.equal(tsPoultry.state, 'Telangana');

  const budget = parseIntentFallback('Show lands under ₹20,000 per month.');
  assert.equal(budget.maxBudget, 20000);
  assert.equal(budget.budgetFrequency, 'monthly');

  const bore = parseIntentFallback('I need 5 acres with borewell.');
  assert.equal(bore.minimumArea, 5);
  assert.equal(bore.borewellRequired, true);

  const teScript = parseIntentFallback('నాకు వ్యవసాయ భూమి కావాలి.');
  assert.equal(teScript.intent, 'land_search');
  assert.equal(teScript.landType, 'agricultural');
  assert.equal(detectPreferredResponseLanguage('నాకు వ్యవసాయ భూమి కావాలి.', 'en'), 'te');

  const romanTe = parseIntentFallback('Naku agriculture land kavali.');
  assert.equal(romanTe.intent, 'land_search');
  assert.equal(romanTe.landType, 'agricultural');
  assert.equal(detectPreferredResponseLanguage('Naku agriculture land kavali.', 'en'), 'te');

  assert.equal(parseIntentFallback('How to create a digital agreement?').intent, 'agreement_help');
  assert.equal(parseIntentFallback('How to send a rent request?').intent, 'app_navigation');
  assert.equal(parseIntentFallback('How to add a land listing?').intent, 'app_navigation');

  // 4-turn follow-up context test
  const history = [
    { role: 'user', content: 'I need agricultural land.' },
    { role: 'assistant', content: 'Here are agricultural lands.' },
    { role: 'user', content: 'In Andhra Pradesh.' },
    { role: 'assistant', content: 'Filtered to Andhra Pradesh.' },
    { role: 'user', content: 'Under ₹20,000 per month.' },
    { role: 'assistant', content: 'Filtered under ₹20,000/month.' },
  ];
  const turn4 = parseIntentFallback('With borewell.', history);
  assert.equal(turn4.intent, 'land_search');
  assert.equal(turn4.landType, 'agricultural');
  assert.equal(turn4.state, 'Andhra Pradesh');
  assert.equal(turn4.maxBudget, 20000);
  assert.equal(turn4.borewellRequired, true);
});

test('Retired verification and agreement respond endpoints remain gated behind auth', async () => {
  const app = createApp();
  const server = app.listen(0);
  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : 3098;
  const baseUrl = `http://127.0.0.1:${port}`;
  const fakeId = '00000000-0000-0000-0000-000000000000';

  try {
    const r1 = await fetch(`${baseUrl}/api/agreements/${fakeId}/respond`, { method: 'POST' });
    assert.ok(r1.status === 401 || r1.status === 410 || r1.status === 503);
    const r2 = await fetch(`${baseUrl}/api/admin/verifications`);
    assert.ok(r2.status === 401 || r2.status === 410 || r2.status === 503);
    const r3 = await fetch(`${baseUrl}/api/listings/${fakeId}/verification`, { method: 'POST' });
    assert.ok(r3.status === 401 || r3.status === 410 || r3.status === 503);
    const r4 = await fetch(`${baseUrl}/api/listings/${fakeId}/verification-docs`);
    assert.ok(r4.status === 401 || r4.status === 410 || r4.status === 503);
  } finally {
    server.close();
  }
});

test('Gemini error classifier handles 400, 401, 403, 404, 429, 500, and 503 without retrying auth errors', () => {
  const invalidKey = classifyGeminiError(new Error('400 API key not valid. API_KEY_INVALID'));
  assert.equal(invalidKey.code, 'API_KEY_INVALID');
  assert.equal(invalidKey.retryable, false);
  assert.equal(invalidKey.isAuthError, true);
  assert.equal(invalidKey.tryFallbackModel, false);

  const e401 = classifyGeminiError(Object.assign(new Error('Unauthorized'), { status: 401 }));
  assert.equal(e401.retryable, false);
  assert.equal(e401.isAuthError, true);

  const e403 = classifyGeminiError(Object.assign(new Error('PERMISSION_DENIED'), { status: 403 }));
  assert.equal(e403.retryable, false);
  assert.equal(e403.isAuthError, true);

  const e400 = classifyGeminiError(Object.assign(new Error('INVALID_ARGUMENT'), { status: 400 }));
  assert.equal(e400.code, 'BAD_REQUEST');
  assert.equal(e400.retryable, false);
  assert.equal(e400.tryFallbackModel, false);

  const e404 = classifyGeminiError(Object.assign(new Error('Model not found'), { status: 404 }));
  assert.equal(e404.retryable, false);
  assert.equal(e404.tryFallbackModel, true);

  const e429Daily = classifyGeminiError(
    Object.assign(new Error('429 Rate limit exceeded (limit: 20 requests per day on Free Tier)'), { status: 429 })
  );
  assert.equal(e429Daily.code, 'RATE_LIMIT_DAILY');
  assert.equal(e429Daily.retryable, false);
  assert.equal(e429Daily.tryFallbackModel, true);

  const e503 = classifyGeminiError(
    Object.assign(new Error('503 gemini-4-hydrogen is currently experiencing high demand'), { status: 503 })
  );
  assert.equal(e503.code, 'HIGH_DEMAND');
  assert.equal(e503.retryable, true);
  assert.equal(e503.tryFallbackModel, true);

  const e500 = classifyGeminiError(Object.assign(new Error('Internal error'), { status: 500 }));
  assert.equal(e500.code, 'SERVER_ERROR');
  assert.equal(e500.retryable, true);
  assert.equal(e500.tryFallbackModel, true);
});
