import { cookies } from 'next/headers';
import { NextResponse, type NextRequest } from 'next/server';
import { recoveryCookie } from './auth';
import { hasSupabase } from './supabase/config';
import { serverClient } from './supabase/server';

function redirectTo(location: string) {
  return new NextResponse(null, {
    status: 303,
    headers: { Location: location, 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer' },
  });
}

export async function finishEmailFlow(request: NextRequest, flow: 'signup' | 'recovery') {
  const query = request.nextUrl.searchParams;
  const code = query.get('code');
  const tokenHash = query.get('token_hash');
  const expired = flow === 'recovery' ? '/link-expired?flow=reset' : '/link-expired';
  const flowId = query.get('sb_flow_id');
  if (!hasSupabase || query.has('error') || (!code && !tokenHash)) return redirectTo(expired);

  const supabase = await serverClient();
  const result = code
    ? await supabase.auth.exchangeCodeForSession(code, flowId ? { flowId } : undefined)
    : tokenHash
      ? await supabase.auth.verifyOtp({ token_hash: tokenHash, type: flow })
      : null;

  if (!result || result.error || !result.data.session || !result.data.user) return redirectTo(expired);
  if (code && 'redirectType' in result.data && (result.data.redirectType === 'recovery') !== (flow === 'recovery')) {
    return redirectTo(expired);
  }

  if (flow === 'recovery') {
    const store = await cookies();
    store.set(recoveryCookie, result.data.user.id, {
      httpOnly: true,
      sameSite: 'lax',
      secure: request.nextUrl.protocol === 'https:',
      path: '/',
      maxAge: 900,
    });
    return redirectTo('/new-password');
  }

  return redirectTo('/email-verified');
}
