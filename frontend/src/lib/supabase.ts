import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

const PLACEHOLDER_VALUES = ['your-project.supabase.co', 'your-anon-key'];

function hasPlaceholderValue(value: string): boolean {
  return PLACEHOLDER_VALUES.some((placeholder) => value.includes(placeholder));
}

let supabaseClient: SupabaseClient | null = null;

export function isSupabaseConfigured(): boolean {
  return Boolean(supabaseUrl && supabaseAnonKey && !hasPlaceholderValue(supabaseUrl) && !hasPlaceholderValue(supabaseAnonKey));
}

function getSupabaseClient(): SupabaseClient {
  if (!isSupabaseConfigured()) {
    throw new Error(
      'Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your .env file.'
    );
  }

  if (!supabaseClient) {
    supabaseClient = createClient(supabaseUrl, supabaseAnonKey);
  }

  return supabaseClient;
}

export async function signIn(email: string, password: string) {
  const client = getSupabaseClient();
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

export async function fetchUserProfile(userId: string) {
  const client = getSupabaseClient();
  const { data, error } = await client
    .from('profiles')
    .select('role, client_id, full_name')
    .eq('id', userId)
    .single();

  if (error) throw new Error('Profile not found. Run: npm run seed:admin');
  return data;
}

export async function signOut() {
  if (!isSupabaseConfigured()) return;
  const client = getSupabaseClient();
  const { error } = await client.auth.signOut();
  if (error) throw error;
}

export async function getSession() {
  if (!isSupabaseConfigured()) return null;
  const client = getSupabaseClient();
  const { data: { session } } = await client.auth.getSession();
  return session;
}

const noopSubscription = { unsubscribe: () => {} };

export function subscribeToSubmissions(eventId: string, callback: (payload: unknown) => void) {
  if (!isSupabaseConfigured()) {
    return noopSubscription;
  }

  return getSupabaseClient()
    .channel(`submissions:${eventId}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'submissions', filter: `event_id=eq.${eventId}` },
      callback
    )
    .subscribe();
}

export function subscribeToNotifications(userId: string, callback: (payload: unknown) => void) {
  if (!isSupabaseConfigured()) {
    return noopSubscription;
  }

  return getSupabaseClient()
    .channel(`notifications:${userId}`)
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` },
      callback
    )
    .subscribe();
}
