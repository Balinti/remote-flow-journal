// App-specific Supabase client for data storage
// Uses environment variables (set via Vercel)

import { createClient, SupabaseClient } from '@supabase/supabase-js';

let appDataClient: SupabaseClient | null = null;
let serverClient: SupabaseClient | null = null;

// Check if app data Supabase is configured
export function isAppDataConfigured(): boolean {
  return !!(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

// Client-side Supabase client for app data
export function getAppDataClient(): SupabaseClient | null {
  if (typeof window === 'undefined') {
    return null; // Server-side, use getServerClient instead
  }

  if (!isAppDataConfigured()) {
    return null; // App data not configured, work in local-only mode
  }

  if (!appDataClient) {
    appDataClient = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        auth: {
          persistSession: false, // We use shared auth for sessions
        },
      }
    );
  }
  return appDataClient;
}

// Server-side Supabase client with service role for admin operations
export function getServerClient(): SupabaseClient | null {
  if (typeof window !== 'undefined') {
    throw new Error('getServerClient should only be called server-side');
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    return null; // Server client not configured
  }

  if (!serverClient) {
    serverClient = createClient(url, serviceKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
  }
  return serverClient;
}

// Types for app data tables
export interface Profile {
  user_id: string;
  plan: 'free' | 'pro';
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  current_period_end: string | null;
  created_at: string;
  updated_at: string;
}

export interface Client {
  id: string;
  user_id: string;
  name: string;
  hourly_rate: number | null;
  created_at: string;
}

export interface WorkItem {
  id: string;
  user_id: string;
  client_id: string | null;
  title: string;
  note: string | null;
  work_date: string;
  duration_minutes: number;
  billable: boolean;
  confirmed: boolean;
  source: string;
  created_at: string;
  updated_at: string;
}

export interface GeneratedArtifact {
  id: string;
  user_id: string;
  client_id: string;
  period_start: string;
  period_end: string;
  type: string;
  content: Record<string, unknown>;
  created_at: string;
}

export interface UsageCounter {
  user_id: string;
  month: string;
  exports_count: number;
}

export interface Subscription {
  user_id: string;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  status: string | null;
  price_id: string | null;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
  updated_at: string;
}
