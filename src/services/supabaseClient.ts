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

const buildTimeUrl = normalizeUrl(
  import.meta.env.VITE_SUPABASE_URL || 'https://hffqbqcvqzilivnkcunt.supabase.co'
);
const buildTimeAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '')
  .trim()
  .replace(/^["']|["']$/g, '');

let activeUrl = buildTimeUrl;
let activeAnonKey = buildTimeAnonKey;

export let isFrontendSupabaseConfigured = Boolean(buildTimeUrl && buildTimeAnonKey);

function buildClient(url: string, anonKey: string): SupabaseClient | null {
  if (!url || !anonKey) return null;
  try {
    return createClient(url, anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  } catch {
    return null;
  }
}

export let supabase: SupabaseClient | null = isFrontendSupabaseConfigured
  ? buildClient(buildTimeUrl, buildTimeAnonKey)
  : null;

let runtimeSynced = false;
let runtimeConfigPromise: Promise<SupabaseClient | null> | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  return supabase;
}

export async function ensureSupabaseClient(): Promise<SupabaseClient | null> {
  if (runtimeSynced && supabase) return supabase;
  if (runtimeConfigPromise) return runtimeConfigPromise;

  runtimeConfigPromise = (async () => {
    try {
      const resp = await fetch('/api/auth/config');
      if (!resp.ok) return supabase;
      const cfg = (await resp.json()) as {
        supabaseUrl?: string;
        supabaseAnonKey?: string;
        configured?: boolean;
      };
      const url = normalizeUrl(cfg.supabaseUrl || buildTimeUrl);
      const key = (cfg.supabaseAnonKey || buildTimeAnonKey).trim().replace(/^["']|["']$/g, '');
      runtimeSynced = true;
      if (url && key) {
        if (!supabase || url !== activeUrl || key !== activeAnonKey) {
          activeUrl = url;
          activeAnonKey = key;
          supabase = buildClient(url, key);
        }
        isFrontendSupabaseConfigured = Boolean(supabase);
        return supabase;
      }
      return supabase;
    } catch {
      return supabase;
    } finally {
      runtimeConfigPromise = null;
    }
  })();

  return runtimeConfigPromise;
}

export function isNetworkFetchError(err: unknown): boolean {
  if (!err) return false;
  const name = err instanceof Error ? err.name : '';
  const msg = err instanceof Error ? err.message : String(err);
  const status = (err as { status?: number })?.status;
  return (
    status === 0 ||
    name === 'AuthRetryableFetchError' ||
    /Failed to fetch|NetworkError|Load failed|fetch failed|ERR_NAME_NOT_RESOLVED|ERR_CONNECTION/i.test(
      msg
    )
  );
}

export async function diagnoseAuthError(err: unknown): Promise<string> {
  const raw = err instanceof Error ? err.message : String(err || '');
  if (!isNetworkFetchError(err)) {
    return raw || 'Authentication failed.';
  }

  try {
    const resp = await fetch('/api/auth/health');
    const data = (await resp.json().catch(() => ({}))) as { message?: string };
    if (data?.message) {
      return data.message;
    }
  } catch {
    return 'Unable to reach the Bhoomi backend server or Supabase authentication service. Ensure the server is running and check your network connection.';
  }

  return `Unable to reach Supabase authentication (${buildTimeUrl}). Please check your internet connection and verify the Supabase project is active.`;
}
