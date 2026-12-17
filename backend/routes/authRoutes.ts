import crypto from 'crypto';
import { Router } from 'express';
import {
  SUPABASE_ANON_KEY,
  SUPABASE_URL,
  diagnoseSupabaseConnectivity,
  formatSupabaseNetworkError,
  getAdminClient,
  getAnonClient,
  getDemoModeEnabled,
  getPrivilegedOrUserClient,
  isSupabaseConfigured,
} from '../config/supabase.ts';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.ts';
import {
  ALLOWED_PUBLIC_ROLES,
  SUPPORTED_LANGUAGES,
  authForgotPasswordSchema,
  authLoginSchema,
  authResendVerificationSchema,
  authSignUpSchema,
  profileUpdateSchema,
} from '../validators/schemas.ts';

const router = Router();

function getAllowedHosts(req: { headers: Record<string, unknown> }): Set<string> {
  const hosts = new Set<string>(['localhost', '127.0.0.1']);
  const appUrl = (process.env.APP_URL || '').trim().replace(/^["']|["']$/g, '');
  try {
    if (appUrl && !appUrl.includes('MY_APP_URL')) {
      hosts.add(new URL(appUrl).host.toLowerCase());
    }
  } catch {
    // ignore invalid APP_URL
  }
  const originHeader = typeof req.headers.origin === 'string' ? req.headers.origin.trim() : '';
  try {
    if (originHeader) hosts.add(new URL(originHeader).host.toLowerCase());
  } catch {
    // ignore invalid origin
  }
  const fwdHost = typeof req.headers['x-forwarded-host'] === 'string' ? req.headers['x-forwarded-host'] : '';
  const host = typeof req.headers.host === 'string' ? req.headers.host : '';
  for (const h of [fwdHost, host]) {
    const first = h.split(',')[0]?.trim().toLowerCase();
    if (first) hosts.add(first);
  }
  return hosts;
}

function resolveCallbackUrl(req: { headers: Record<string, unknown>; protocol?: string }, explicit?: string): string | undefined {
  if (explicit && /^https?:\/\//i.test(explicit)) {
    try {
      const parsed = new URL(explicit);
      const allowed = getAllowedHosts(req);
      if (
        (parsed.protocol === 'https:' || parsed.protocol === 'http:') &&
        (allowed.has(parsed.host.toLowerCase()) || allowed.has(parsed.hostname.toLowerCase()))
      ) {
        return `${parsed.origin}/auth/callback`;
      }
    } catch {
      // fall through to server-derived callback
    }
  }
  const appUrl = (process.env.APP_URL || '').trim().replace(/^["']|["']$/g, '').replace(/\/+$/, '');
  if (appUrl && /^https?:\/\//i.test(appUrl) && !appUrl.includes('MY_APP_URL')) {
    return `${appUrl}/auth/callback`;
  }
  const originHeader = typeof req.headers.origin === 'string' ? req.headers.origin.trim() : '';
  if (originHeader && /^https?:\/\//i.test(originHeader)) {
    return `${originHeader.replace(/\/+$/, '')}/auth/callback`;
  }
  const host = typeof req.headers['x-forwarded-host'] === 'string'
    ? req.headers['x-forwarded-host'].split(',')[0].trim()
    : typeof req.headers.host === 'string'
    ? req.headers.host
    : '';
  const proto = typeof req.headers['x-forwarded-proto'] === 'string'
    ? req.headers['x-forwarded-proto'].split(',')[0].trim()
    : req.protocol || 'https';
  if (host && !host.includes('localhost') && !host.includes('127.0.0.1')) {
    return `${proto}://${host}/auth/callback`;
  }
  return undefined;
}

function extractSafeMetadata(meta?: Record<string, unknown>) {
  const rawRole = typeof meta?.role === 'string' ? meta.role : 'user';
  const role = (ALLOWED_PUBLIC_ROLES as readonly string[]).includes(rawRole)
    ? (rawRole as 'user' | 'land_owner' | 'land_seeker')
    : 'user';

  const rawLang =
    typeof meta?.preferred_language === 'string' ? meta.preferred_language : 'en';
  const preferred_language = (SUPPORTED_LANGUAGES as readonly string[]).includes(rawLang)
    ? rawLang
    : 'en';

  const full_name = typeof meta?.full_name === 'string' ? meta.full_name.trim() : '';
  const phone = typeof meta?.phone === 'string' ? meta.phone.trim() : '';

  return { full_name, phone, preferred_language, role };
}

router.get('/status', async (_req, res) => {
  const anon = getAnonClient();
  const demoModeEnabled = await getDemoModeEnabled(anon);
  res.json({
    supabaseConfigured: isSupabaseConfigured(),
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    adminPasscodeConfigured: Boolean(process.env.ADMIN_PASSCODE),
    demoModeEnabled,
  });
});

// Public client runtime config (URL + anon/publishable key only; never service role key)
router.get('/config', (_req, res) => {
  res.json({
    supabaseUrl: SUPABASE_URL,
    supabaseAnonKey: SUPABASE_ANON_KEY,
    configured: isSupabaseConfigured(),
  });
});

// Live Supabase reachability diagnostic (helps replace generic "Failed to fetch" with real cause)
router.get('/health', async (_req, res) => {
  const diag = await diagnoseSupabaseConnectivity();
  res.status(diag.ok ? 200 : diag.status).json(diag);
});

router.post('/signup', async (req, res) => {
  const parsed = authSignUpSchema.safeParse(req.body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message || 'Invalid registration details.';
    res.status(400).json({ error: firstIssue, details: parsed.error.flatten() });
    return;
  }

  const anon = getAnonClient();
  if (!anon) {
    res.status(503).json({
      error:
        'Supabase is not configured on the server. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.',
    });
    return;
  }

  const {
    email,
    password,
    full_name,
    phone,
    preferred_language,
    email_redirect_to,
  } = parsed.data;

  try {
    const callbackUrl = resolveCallbackUrl(req, email_redirect_to);
    const { data, error } = await anon.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: callbackUrl,
        data: {
          full_name,
          phone,
          preferred_language,
        },
      },
    });

    if (error) {
      const msg = error.message || 'Signup failed.';
      if (/fetch failed|Failed to fetch|AuthRetryableFetchError/i.test(msg) || error.status === 0) {
        res.status(503).json({ error: formatSupabaseNetworkError(error) });
        return;
      }
      const status = error.status && error.status >= 400 && error.status < 600 ? error.status : 400;
      res.status(status).json({ error: msg });
      return;
    }

    // Supabase returns identities: [] when an account already exists and email confirmation is enabled
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      res.status(409).json({
        error:
          'An account with this email address already exists. Please sign in or use Forgot Password.',
      });
      return;
    }

    let profile = null;
    if (data.user) {
      const profileClient = getPrivilegedOrUserClient(data.session?.access_token);
      if (profileClient) {
        const { data: upserted } = await profileClient
          .from('profiles')
          .upsert(
            {
              id: data.user.id,
              email: data.user.email || email,
              full_name,
              phone,
              preferred_language,
            },
            { onConflict: 'id' }
          )
          .select()
          .maybeSingle();

        profile = upserted || null;

        await profileClient.from('activity_logs').insert({
          user_id: data.user.id,
          action_type: 'account_created',
          entity_type: 'profile',
          entity_id: data.user.id,
          details_json: { preferred_language },
        });
      }
    }

    res.status(201).json({
      user: data.user,
      session: data.session,
      needsEmailVerification: !data.session,
      profile,
    });
  } catch (err) {
    res.status(503).json({ error: formatSupabaseNetworkError(err) });
  }
});

router.post('/login', async (req, res) => {
  const parsed = authLoginSchema.safeParse(req.body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message || 'Invalid login credentials.';
    res.status(400).json({ error: firstIssue });
    return;
  }

  const anon = getAnonClient();
  if (!anon) {
    res.status(503).json({
      error:
        'Supabase is not configured on the server. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.',
    });
    return;
  }

  try {
    const { data, error } = await anon.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password,
    });

    if (error) {
      const msg = error.message || 'Sign in failed.';
      if (/fetch failed|Failed to fetch|AuthRetryableFetchError/i.test(msg) || error.status === 0) {
        res.status(503).json({ error: formatSupabaseNetworkError(error) });
        return;
      }
      const status = error.status && error.status >= 400 && error.status < 600 ? error.status : 400;
      res.status(status).json({ error: msg });
      return;
    }

    res.json({ user: data.user, session: data.session });
  } catch (err) {
    res.status(503).json({ error: formatSupabaseNetworkError(err) });
  }
});

router.post('/forgot-password', async (req, res) => {
  const parsed = authForgotPasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message || 'Please enter a valid email address.';
    res.status(400).json({ error: firstIssue });
    return;
  }

  const anon = getAnonClient();
  if (!anon) {
    res.status(503).json({
      error:
        'Supabase is not configured on the server. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.',
    });
    return;
  }

  try {
    const callbackUrl = resolveCallbackUrl(req, parsed.data.redirect_to);
    const { error } = await anon.auth.resetPasswordForEmail(parsed.data.email, {
      redirectTo: callbackUrl,
    });

    if (error) {
      const msg = error.message || 'Unable to send password reset email.';
      if (/fetch failed|Failed to fetch|AuthRetryableFetchError/i.test(msg) || error.status === 0) {
        res.status(503).json({ error: formatSupabaseNetworkError(error) });
        return;
      }
      const status = error.status && error.status >= 400 && error.status < 600 ? error.status : 400;
      res.status(status).json({ error: msg });
      return;
    }

    res.json({ ok: true });
  } catch (err) {
    res.status(503).json({ error: formatSupabaseNetworkError(err) });
  }
});

router.post('/resend-verification', async (req, res) => {
  const parsed = authResendVerificationSchema.safeParse(req.body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message || 'Please enter a valid email address.';
    res.status(400).json({ error: firstIssue });
    return;
  }

  const anon = getAnonClient();
  if (!anon) {
    res.status(503).json({
      error:
        'Supabase is not configured on the server. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.',
    });
    return;
  }

  try {
    const callbackUrl = resolveCallbackUrl(req, parsed.data.email_redirect_to);
    const { error } = await anon.auth.resend({
      type: 'signup',
      email: parsed.data.email,
      options: {
        emailRedirectTo: callbackUrl,
      },
    });

    if (error) {
      const msg = error.message || 'Unable to resend verification email.';
      if (/fetch failed|Failed to fetch|AuthRetryableFetchError/i.test(msg) || error.status === 0) {
        res.status(503).json({ error: formatSupabaseNetworkError(error) });
        return;
      }
      const status = error.status && error.status >= 400 && error.status < 600 ? error.status : 400;
      res.status(status).json({ error: msg });
      return;
    }

    res.json({ ok: true });
  } catch (err) {
    res.status(503).json({ error: formatSupabaseNetworkError(err) });
  }
});

router.get('/me', requireAuth, async (req: AuthenticatedRequest, res) => {
  const client = getPrivilegedOrUserClient(req.accessToken);
  if (!client || !req.userId) {
    res.status(503).json({ error: 'Database client unavailable.' });
    return;
  }

  const meta = extractSafeMetadata(req.userMetadata);

  let { data: profile, error } = await client
    .from('profiles')
    .select('*')
    .eq('id', req.userId)
    .maybeSingle();

  if (error) {
    res.status(500).json({ error: error.message });
    return;
  }

  if (!profile) {
    const { data: created, error: upsertErr } = await client
      .from('profiles')
      .upsert(
        {
          id: req.userId,
          email: req.userEmail || '',
          full_name: meta.full_name,
          phone: meta.phone,
          preferred_language: meta.preferred_language,
        },
        { onConflict: 'id' }
      )
      .select()
      .single();

    if (upsertErr) {
      res.status(500).json({ error: upsertErr.message });
      return;
    }
    profile = created;
  } else if (
    (!profile.full_name && meta.full_name) ||
    (!profile.phone && meta.phone)
  ) {
    const { data: healed } = await client
      .from('profiles')
      .update({
        full_name: profile.full_name || meta.full_name,
        phone: profile.phone || meta.phone,
      })
      .eq('id', req.userId)
      .select()
      .maybeSingle();
    if (healed) {
      profile = healed;
    }
  }

  res.json({ profile });
});

router.put('/me', requireAuth, async (req: AuthenticatedRequest, res) => {
  const parsed = profileUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid profile details.', details: parsed.error.flatten() });
    return;
  }

  const client = getPrivilegedOrUserClient(req.accessToken);
  if (!client || !req.userId) {
    res.status(503).json({ error: 'Database client unavailable.' });
    return;
  }

  const updates: Record<string, unknown> = {
    full_name: parsed.data.full_name,
    phone: parsed.data.phone,
    preferred_language: parsed.data.preferred_language,
    state_id: parsed.data.state_id ?? null,
    district_id: parsed.data.district_id ?? null,
  };

  // Protected fields (role, is_active, email) are never writable via public profile update.

  const { data, error } = await client
    .from('profiles')
    .update(updates)
    .eq('id', req.userId)
    .select()
    .single();

  if (error) {
    res.status(400).json({ error: error.message });
    return;
  }

  await client.from('activity_logs').insert({
    user_id: req.userId,
    action_type: 'profile_updated',
    entity_type: 'profile',
    entity_id: req.userId,
    details_json: { preferred_language: parsed.data.preferred_language },
  });

  res.json({ profile: data });
});

// Secure server-side Admin Claim (requires verified ADMIN_PASSCODE or allowlisted ADMIN_EMAILS)
router.post('/admin-claim', requireAuth, async (req: AuthenticatedRequest, res) => {
  const adminClient = getAdminClient();
  if (!adminClient) {
    res.status(503).json({
      error:
        'Server-side SUPABASE_SERVICE_ROLE_KEY is required to verify and assign protected admin roles.',
    });
    return;
  }

  const allowlistedEmails = (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  const callerEmail = (req.userEmail || '').toLowerCase();
  const isAllowlisted = allowlistedEmails.includes(callerEmail);

  const configuredPasscode = process.env.ADMIN_PASSCODE || '';
  const submittedPasscode = typeof req.body?.passcode === 'string' ? req.body.passcode : '';

  let passcodeValid = false;
  if (configuredPasscode && submittedPasscode) {
    const a = Buffer.from(configuredPasscode);
    const b = Buffer.from(submittedPasscode);
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
      passcodeValid = true;
    }
  }

  if (!isAllowlisted && !passcodeValid) {
    res.status(403).json({
      error: 'Invalid admin credentials. Public accounts cannot self-assign admin access.',
    });
    return;
  }

  const { data, error } = await adminClient
    .from('profiles')
    .update({ role: 'admin' })
    .eq('id', req.userId!)
    .select()
    .single();

  if (error) {
    res.status(500).json({ error: error.message });
    return;
  }

  await adminClient.from('admin_audit_logs').insert({
    admin_id: req.userId!,
    action: 'admin_role_verified',
    target_table: 'profiles',
    target_id: req.userId!,
    details_json: { method: isAllowlisted ? 'allowlist' : 'passcode' },
  });

  res.json({ profile: data });
});

export default router;
