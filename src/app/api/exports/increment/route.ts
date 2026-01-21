import { NextRequest, NextResponse } from 'next/server';
import { getServerClient } from '@/lib/supabase/app-data';
import { FREE_LIMITS, PRO_LIMITS } from '@/lib/types';
import { format, startOfMonth } from 'date-fns';

export async function POST(request: NextRequest) {
  try {
    // Get user ID from request body
    const body = await request.json();
    const { userId } = body;

    if (!userId) {
      return NextResponse.json(
        { error: 'User ID required', canExport: true }, // Allow anonymous
        { status: 200 }
      );
    }

    const supabase = getServerClient();

    if (!supabase) {
      // App data not configured, allow export
      return NextResponse.json({ success: true, canExport: true });
    }

    // Get user's plan
    const { data: profile } = await supabase
      .from('profiles')
      .select('plan')
      .eq('user_id', userId)
      .single();

    const plan = profile?.plan || 'free';
    const limits = plan === 'pro' ? PRO_LIMITS : FREE_LIMITS;

    // Get current month usage
    const currentMonth = format(startOfMonth(new Date()), 'yyyy-MM-dd');

    const { data: usage } = await supabase
      .from('usage_counters')
      .select('exports_count')
      .eq('user_id', userId)
      .eq('month', currentMonth)
      .single();

    const currentCount = usage?.exports_count || 0;

    // Check if can export
    if (plan !== 'pro' && currentCount >= limits.exportsPerMonth) {
      return NextResponse.json({
        success: false,
        canExport: false,
        message: 'Export limit reached for this month',
        exportsUsed: currentCount,
        exportsLimit: limits.exportsPerMonth,
      });
    }

    // Increment usage
    if (usage) {
      await supabase
        .from('usage_counters')
        .update({ exports_count: currentCount + 1 })
        .eq('user_id', userId)
        .eq('month', currentMonth);
    } else {
      await supabase
        .from('usage_counters')
        .insert({
          user_id: userId,
          month: currentMonth,
          exports_count: 1,
        });
    }

    return NextResponse.json({
      success: true,
      canExport: true,
      exportsUsed: currentCount + 1,
      exportsLimit: limits.exportsPerMonth,
    });
  } catch (error) {
    console.error('Export increment error:', error);
    // On error, allow export to avoid blocking user
    return NextResponse.json({ success: true, canExport: true });
  }
}
