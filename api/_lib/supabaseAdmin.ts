import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export function isSupabaseAdminConfigured(): boolean {
  return Boolean(
    (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL) &&
      process.env.SUPABASE_SERVICE_ROLE_KEY
  );
}

export function getSupabaseAdmin(): SupabaseClient | null {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;

  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function verifyAdminFromBearer(authHeader?: string | string[]): Promise<
  | { ok: true; userId: string; adminClient: SupabaseClient }
  | { ok: false; status: number; error: string }
> {
  const adminClient = getSupabaseAdmin();
  if (!adminClient) {
    return {
      ok: false,
      status: 503,
      error: 'Server Supabase admin credentials (SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY) are not configured.',
    };
  }

  const headerStr = Array.isArray(authHeader) ? authHeader[0] : authHeader;
  const token = headerStr?.startsWith('Bearer ') ? headerStr.slice(7).trim() : '';
  if (!token) {
    return { ok: false, status: 401, error: 'Missing Authorization Bearer token.' };
  }

  const { data: userData, error: authErr } = await adminClient.auth.getUser(token);
  if (authErr || !userData.user) {
    return { ok: false, status: 401, error: 'Invalid or expired session token.' };
  }

  const { data: roles, error: roleErr } = await adminClient
    .from('user_roles')
    .select('role')
    .eq('user_id', userData.user.id)
    .eq('role', 'admin');

  if (roleErr || !roles || roles.length === 0) {
    return { ok: false, status: 403, error: 'Forbidden: Administrator role required.' };
  }

  return { ok: true, userId: userData.user.id, adminClient };
}
