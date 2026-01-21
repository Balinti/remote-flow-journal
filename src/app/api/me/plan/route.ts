import { NextRequest, NextResponse } from 'next/server';
import { getServerClient } from '@/lib/supabase/app-data';
import { FREE_LIMITS, PRO_LIMITS, UserPlan } from '@/lib/types';
import { format, startOfMonth } from 'date-fns';

export async function GET(request: NextRequest) {
  try {
    // Get user ID from query params
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    if (!userId) {
      // Anonymous user - return free plan
      return NextResponse.json({
        plan: 'free',
        limits: FREE_LIMITS,
        usage: {
          clientsCount: 0,
          exportsThisMonth: 0,
        },
        canExport: true,
        canAddClient: true,
      } as UserPlan);
    }

    const supabase = getServerClient();

    if (!supabase) {
      // App data not configured, return free plan defaults
      return NextResponse.json({
        plan: 'free',
        limits: FREE_LIMITS,
        usage: {
          clientsCount: 0,
          exportsThisMonth: 0,
        },
        canExport: true,
        canAddClient: true,
      } as UserPlan);
    }

    // Get user's profile/subscription
    const [profileResult, subscriptionResult, clientsResult, usageResult] = await Promise.all([
      supabase.from('profiles').select('plan').eq('user_id', userId).single(),
      supabase.from('subscriptions').select('status, price_id').eq('user_id', userId).single(),
      supabase.from('clients').select('id', { count: 'exact' }).eq('user_id', userId),
      supabase
        .from('usage_counters')
        .select('exports_count')
        .eq('user_id', userId)
        .eq('month', format(startOfMonth(new Date()), 'yyyy-MM-dd'))
        .single(),
    ]);

    // Determine plan from subscription or profile
    let plan: 'free' | 'pro' = 'free';

    if (subscriptionResult.data?.status === 'active') {
      plan = 'pro';
    } else if (profileResult.data?.plan === 'pro') {
      plan = 'pro';
    }

    const limits = plan === 'pro' ? PRO_LIMITS : FREE_LIMITS;
    const clientsCount = clientsResult.count || 0;
    const exportsThisMonth = usageResult.data?.exports_count || 0;

    const canExport = plan === 'pro' || exportsThisMonth < limits.exportsPerMonth;
    const canAddClient = plan === 'pro' || clientsCount < limits.maxClients;

    return NextResponse.json({
      plan,
      limits,
      usage: {
        clientsCount,
        exportsThisMonth,
      },
      canExport,
      canAddClient,
    } as UserPlan);
  } catch (error) {
    console.error('Get plan error:', error);
    // On error, return free plan with generous defaults
    return NextResponse.json({
      plan: 'free',
      limits: FREE_LIMITS,
      usage: {
        clientsCount: 0,
        exportsThisMonth: 0,
      },
      canExport: true,
      canAddClient: true,
    } as UserPlan);
  }
}
