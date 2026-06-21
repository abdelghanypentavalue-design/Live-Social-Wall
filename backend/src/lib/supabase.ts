import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { config } from '../config/index.js';

let supabaseAdmin: SupabaseClient | null = null;

const PLACEHOLDER_VALUES = [
  'your-project.supabase.co',
  'your-anon-key',
  'your-service-role-key',
];

function hasPlaceholderValue(value: string): boolean {
  return PLACEHOLDER_VALUES.some((placeholder) => value.includes(placeholder));
}

export function isSupabaseConfigured(): boolean {
  const { url, anonKey, serviceRoleKey } = config.supabase;
  return Boolean(
    url &&
    anonKey &&
    serviceRoleKey &&
    !hasPlaceholderValue(url) &&
    !hasPlaceholderValue(anonKey) &&
    !hasPlaceholderValue(serviceRoleKey)
  );
}

export function getSupabaseAdmin(): SupabaseClient {
  if (!isSupabaseConfigured()) {
    throw new Error(
      'Supabase is not configured. Set SUPABASE_URL, SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY in .env'
    );
  }

  if (!supabaseAdmin) {
    supabaseAdmin = createClient(config.supabase.url, config.supabase.serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
  }

  return supabaseAdmin;
}

export function getSupabaseClient(accessToken?: string): SupabaseClient {
  if (!isSupabaseConfigured()) {
    throw new Error('Supabase is not configured');
  }

  return createClient(config.supabase.url, config.supabase.anonKey, {
    global: accessToken ? { headers: { Authorization: `Bearer ${accessToken}` } } : undefined,
  });
}
