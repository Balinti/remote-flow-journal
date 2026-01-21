// Shared Supabase client for authentication and user_tracking ONLY
// DO NOT use this for app data - use app-data.ts instead

import { createClient, SupabaseClient } from '@supabase/supabase-js';

// Hardcoded shared auth credentials (as specified)
const SHARED_SUPABASE_URL = 'https://api.srv936332.hstgr.cloud';
const SHARED_SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyAgCiAgICAicm9sZSI6ICJhbm9uIiwKICAgICJpc3MiOiAic3VwYWJhc2UtZGVtbyIsCiAgICAiaWF0IjogMTY0MTc2OTIwMCwKICAgICJleHAiOiAxNzk5NTM1NjAwCn0.dc_X5iR_VP_qT0zsiyj_I_OZ2T9FtRU2BBNWN8Bu4GE';

const APP_SLUG = 'remote-flow-journal';

let sharedAuthClient: SupabaseClient | null = null;

export function getSharedAuthClient(): SupabaseClient {
  if (!sharedAuthClient) {
    sharedAuthClient = createClient(SHARED_SUPABASE_URL, SHARED_SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }
  return sharedAuthClient;
}

// Track user login in the shared user_tracking table
export async function trackUserLogin(userId: string, email: string): Promise<void> {
  const client = getSharedAuthClient();

  try {
    // Try to get existing record
    const { data: existing } = await client
      .from('user_tracking')
      .select('login_cnt')
      .eq('user_id', userId)
      .eq('app', APP_SLUG)
      .single();

    if (existing) {
      // Update existing record
      await client
        .from('user_tracking')
        .update({
          login_cnt: (existing.login_cnt || 0) + 1,
          last_login_ts: new Date().toISOString(),
          email: email,
        })
        .eq('user_id', userId)
        .eq('app', APP_SLUG);
    } else {
      // Insert new record
      await client
        .from('user_tracking')
        .insert({
          user_id: userId,
          email: email,
          app: APP_SLUG,
          date_registered_ts: new Date().toISOString(),
          login_cnt: 1,
          last_login_ts: new Date().toISOString(),
        });
    }
  } catch (error) {
    // Log but don't crash the app if tracking fails
    console.error('Failed to track user login:', error);
  }
}

export { APP_SLUG };
