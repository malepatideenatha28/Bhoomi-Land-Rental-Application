import type { NextFunction, Request, Response } from 'express';
import {
  formatSupabaseNetworkError,
  getAnonClient,
  getPrivilegedOrUserClient,
  isSupabaseConfigured,
} from '../config/supabase.ts';

export interface AuthenticatedProfile {
  id: string;
  email: string;
  full_name: string;
  phone: string;
  preferred_language: string;
  role: 'user' | 'land_owner' | 'land_seeker' | 'admin';
  avatar_url?: string | null;
  state_id?: string | null;
  district_id?: string | null;
  is_active: boolean;
}

export interface AuthenticatedRequest extends Request {
  accessToken?: string;
  userId?: string;
  userEmail?: string;
  userMetadata?: Record<string, unknown>;
  profile?: AuthenticatedProfile;
}

export function extractBearerToken(req: Request): string | undefined {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return undefined;
  return header.slice(7).trim() || undefined;
}

export async function optionalAuth(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!isSupabaseConfigured()) {
      next();
      return;
    }
    const token = extractBearerToken(req);
    if (!token) {
      next();
      return;
    }

    const anon = getAnonClient();
    if (!anon) {
      next();
      return;
    }

    const { data, error } = await anon.auth.getUser(token);
    if (error || !data.user) {
      next();
      return;
    }

    req.accessToken = token;
    req.userId = data.user.id;
    req.userEmail = data.user.email || '';
    req.userMetadata = (data.user.user_metadata || {}) as Record<string, unknown>;

    const client = getPrivilegedOrUserClient(token);
    if (client) {
      const { data: profile } = await client
        .from('profiles')
        .select('*')
        .eq('id', data.user.id)
        .maybeSingle();

      if (profile) {
        req.profile = profile as AuthenticatedProfile;
      }
    }
    next();
  } catch {
    next();
  }
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  if (!isSupabaseConfigured()) {
    res.status(503).json({
      error: 'Supabase configuration is missing. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.',
      code: 'SUPABASE_NOT_CONFIGURED',
    });
    return;
  }

  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }

  const anon = getAnonClient();
  if (!anon) {
    res.status(503).json({ error: 'Authentication service unavailable.' });
    return;
  }

  let userData: Awaited<ReturnType<typeof anon.auth.getUser>>['data'] | null = null;
  let userErr: Awaited<ReturnType<typeof anon.auth.getUser>>['error'] | null = null;

  try {
    const result = await anon.auth.getUser(token);
    userData = result.data;
    userErr = result.error;
  } catch (err) {
    res.status(503).json({ error: formatSupabaseNetworkError(err) });
    return;
  }

  if (userErr || !userData?.user) {
    const msg = userErr?.message || '';
    if (/fetch failed|ENOTFOUND|ETIMEDOUT|ECONNREFUSED|AuthRetryableFetchError/i.test(msg)) {
      res.status(503).json({ error: formatSupabaseNetworkError(userErr) });
      return;
    }
    res.status(401).json({ error: msg || 'Invalid or expired session token.' });
    return;
  }

  req.accessToken = token;
  req.userId = userData.user.id;
  req.userEmail = userData.user.email || '';
  req.userMetadata = (userData.user.user_metadata || {}) as Record<string, unknown>;

  const client = getPrivilegedOrUserClient(token);
  if (client) {
    const { data: profile } = await client
      .from('profiles')
      .select('*')
      .eq('id', userData.user.id)
      .maybeSingle();

    if (profile) {
      if (profile.is_active === false) {
        res.status(403).json({ error: 'Your account has been suspended by an administrator.' });
        return;
      }
      req.profile = profile as AuthenticatedProfile;
    }
  }

  next();
}

export function requireRole(allowedRoles: Array<'user' | 'land_owner' | 'land_seeker' | 'admin'>) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.userId) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const role = req.profile?.role;
    if (!role || !allowedRoles.includes(role)) {
      res.status(403).json({
        error: 'You do not have permission to access this resource.',
      });
      return;
    }
    next();
  };
}
