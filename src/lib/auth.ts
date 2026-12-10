import { cache } from 'react';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { hasSupabase } from './supabase/config';
import { serverClient } from './supabase/server';

export const workspaceCookie = 'decomledger-workspace';
export const recoveryCookie = 'decomledger-recovery';

export const verifiedUser = cache(async () => {
  if (!hasSupabase) return null;
  const supabase = await serverClient();
  const { data, error } = await supabase.auth.getUser();
  if (error && error.name !== 'AuthSessionMissingError' && error.status !== 401 && error.status !== 403) {
    throw error;
  }
  return data.user;
});

export async function requireUser(destination = '/sign-in') {
  const user = await verifiedUser();
  if (!user) redirect(destination);
  if (!user.email_confirmed_at) redirect('/verify-email');
  return user;
}

export async function emailRedirect(path: '/email-verified.html' | '/new-password.html') {
  const requestHeaders = await headers();
  const host = requestHeaders.get('host');
  if (!host) throw new Error('The application address is unavailable.');
  const local = /^(localhost|127\.0\.0\.1|\[::1\])(:[0-9]+)?$/.test(host);
  return new URL(path, `${local ? 'http' : 'https'}://${host}`).href;
}

export async function selectWorkspace(id: string) {
  const store = await cookies();
  const requestHeaders = await headers();
  store.set(workspaceCookie, id, {
    httpOnly: true,
    sameSite: 'lax',
    secure: requestHeaders.get('x-forwarded-proto') === 'https',
    path: '/',
    maxAge: 60 * 60 * 24 * 90,
  });
}
