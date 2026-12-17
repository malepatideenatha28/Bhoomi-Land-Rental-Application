import { createClient, type SupabaseClient } from '@supabase/supabase-js';

function normalizeUrl(raw?: string): string {
  let cleaned = (raw || '').trim().replace(/^["']|["']$/g, '').trim().replace(/\/+$/, '');
  if (!cleaned) return '';
  if (!/^https?:\/\//i.test(cleaned)) {
    if (/^[a-z0-9]{15,30}$/i.test(cleaned)) {
      cleaned = `https://${cleaned}.supabase.co`;
    } else {
      cleaned = `https://${cleaned}`;
    }
  }
  try {
    const parsed = new URL(cleaned);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.origin;
    }
  } catch {
    // fall through
  }
  return '';
}

export const SUPABASE_URL = normalizeUrl(
  process.env.VITE_SUPABASE_URL ||
    process.env.SUPABASE_URL ||
    'https://hffqbqcvqzilivnkcunt.supabase.co'
);

export const SUPABASE_ANON_KEY = (
  process.env.VITE_SUPABASE_ANON_KEY ||
  process.env.SUPABASE_ANON_KEY ||
  ''
).trim();

export const SUPABASE_SERVICE_ROLE_KEY = (
  process.env.SUPABASE_SERVICE_ROLE_KEY || ''
)
  .trim()
  .replace(/^["']|["']$/g, '');

export function isServiceRoleKeyValid(): boolean {
  if (!SUPABASE_SERVICE_ROLE_KEY) return false;
  if (SUPABASE_SERVICE_ROLE_KEY.startsWith('sb_secret_')) return true;
  if (SUPABASE_SERVICE_ROLE_KEY.startsWith('eyJ')) {
    try {
      const parts = SUPABASE_SERVICE_ROLE_KEY.split('.');
      if (parts.length !== 3) return false;
      const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')) as {
        role?: string;
      };
      return payload?.role === 'service_role';
    } catch {
      return false;
    }
  }
  return false;
}

export function isSupabaseConfigured(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
}

export function getAnonClient(): SupabaseClient | null {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return null;
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function getUserScopedClient(accessToken?: string): SupabaseClient | null {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) return null;
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: accessToken
      ? { headers: { Authorization: `Bearer ${accessToken}` } }
      : undefined,
  });
}

export function getAdminClient(): SupabaseClient | null {
  if (!SUPABASE_URL || !isServiceRoleKeyValid()) return null;
  return createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function getPrivilegedOrUserClient(accessToken?: string): SupabaseClient | null {
  return getAdminClient() || getUserScopedClient(accessToken);
}

export async function getDemoModeEnabled(client: SupabaseClient | null): Promise<boolean> {
  if (!client) return true;
  try {
    const { data, error } = await client
      .from('platform_settings')
      .select('demo_mode_enabled')
      .eq('id', 'global')
      .maybeSingle();
    if (error || !data) return true;
    return Boolean(data.demo_mode_enabled);
  } catch {
    return true;
  }
}

export function formatSupabaseNetworkError(err: unknown): string {
  const host = (() => {
    try {
      return new URL(SUPABASE_URL).host;
    } catch {
      return SUPABASE_URL;
    }
  })();

  const messages: string[] = [];
  const codes: string[] = [];
  let current: unknown = err;
  for (let depth = 0; depth < 6 && current && typeof current === 'object'; depth++) {
    const rec = current as { message?: unknown; code?: unknown; cause?: unknown };
    if (typeof rec.message === 'string' && rec.message) messages.push(rec.message);
    if (typeof rec.code === 'string' && rec.code) codes.push(rec.code);
    current = rec.cause;
  }

  const raw = err instanceof Error ? err.message : String(err || '');
  const combined = `${raw} ${codes.join(' ')} ${messages.join(' ')}`.trim();

  if (/ENOTFOUND|no such host|NXDOMAIN|EAI_AGAIN/i.test(combined)) {
    return `Cannot reach Supabase host "${host}": DNS lookup failed (host does not exist or is unreachable). Verify VITE_SUPABASE_URL in your environment and confirm the Supabase project is active (not paused or deleted).`;
  }
  if (/ECONNREFUSED/i.test(combined)) {
    return `Connection refused by Supabase host "${host}". Check your Project URL and project status.`;
  }
  if (/ETIMEDOUT|AbortError|TimeoutError|timed out/i.test(combined)) {
    return `Connection to Supabase host "${host}" timed out. Check network connectivity and ensure the Supabase project is active.`;
  }
  if (/502|Bad Gateway|HTTP Tunneling/i.test(combined)) {
    return `Cannot reach Supabase host "${host}" (DNS resolution failed or project host unavailable). Confirm the Project URL in Supabase Dashboard and ensure the project is active (not paused).`;
  }
  if (/fetch failed|Failed to fetch/i.test(raw)) {
    const detail = messages.find((m) => m !== raw) || raw;
    return `Network error reaching Supabase (${host}): ${detail}. Verify VITE_SUPABASE_URL and that the Supabase project is active.`;
  }
  return raw || 'Unable to connect to Supabase authentication service.';
}

export async function diagnoseSupabaseConnectivity(): Promise<{
  ok: boolean;
  status: number;
  host: string;
  message: string;
}> {
  const host = (() => {
    try {
      return new URL(SUPABASE_URL).host;
    } catch {
      return SUPABASE_URL;
    }
  })();

  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      status: 503,
      host,
      message: 'Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.',
    };
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const resp = await fetch(`${SUPABASE_URL}/auth/v1/settings`, {
      headers: { apikey: SUPABASE_ANON_KEY },
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (resp.status === 540) {
      return {
        ok: false,
        status: 540,
        host,
        message: `Supabase project "${host}" is currently paused. Restore the project from the Supabase Dashboard.`,
      };
    }

    if (resp.status === 401 || resp.status === 403) {
      return {
        ok: false,
        status: resp.status,
        host,
        message: `Supabase rejected VITE_SUPABASE_ANON_KEY (HTTP ${resp.status}). Verify your anon/publishable key in Supabase Project Settings.`,
      };
    }

    if (!resp.ok) {
      const body = await resp.text().catch(() => '');
      return {
        ok: false,
        status: resp.status,
        host,
        message: `Supabase auth endpoint returned HTTP ${resp.status}${body ? `: ${body.slice(0, 160)}` : ''}.`,
      };
    }

    return {
      ok: true,
      status: resp.status,
      host,
      message: `Connected to Supabase (${host}).`,
    };
  } catch (err) {
    return {
      ok: false,
      status: 503,
      host,
      message: formatSupabaseNetworkError(err),
    };
  }
}
