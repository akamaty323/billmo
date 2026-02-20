import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { Env } from '../types';

let supabaseClient: SupabaseClient | null = null;

export function createSupabaseClient(env: Env, useServiceRole = false): SupabaseClient {
  const supabaseUrl = env.SUPABASE_URL;
  const supabaseKey = useServiceRole ? env.SUPABASE_SERVICE_ROLE_KEY : env.SUPABASE_ANON_KEY;

  // Return cached client if available
  if (supabaseClient) {
    return supabaseClient;
  }

  supabaseClient = createClient(supabaseUrl, supabaseKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });

  return supabaseClient;
}

// Helper function to get service role client (for admin operations)
export function getServiceRoleClient(env: Env): SupabaseClient {
  return createSupabaseClient(env, true);
}
