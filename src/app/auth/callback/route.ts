import { NextResponse } from 'next/server';

// OAuth callback handler
// The actual auth state change is handled by the Supabase client in the browser
// This route just redirects the user back to the app
export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const origin = requestUrl.origin;

  // Redirect to the app after OAuth callback
  return NextResponse.redirect(`${origin}/app`);
}
