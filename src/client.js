import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
export const supabase = url && key
  ? createClient(url, key, { auth: { flowType: 'pkce', detectSessionInUrl: true } })
  : null;

export function unwrap({ data, error }) {
  if (error) throw error;
  return data;
}

export async function currentUser() {
  const { session } = unwrap(await supabase.auth.getSession());
  if (!session) return null;

  const { data, error } = await supabase.auth.getUser();
  if (error?.status === 401 || error?.code === 'session_not_found') {
    await supabase.auth.signOut({ scope: 'local' });
    return null;
  }
  if (error) throw error;
  return data.user;
}

export const urlFor = path => new URL(path, location.origin).href;

export function readableError(error) {
  if (error?.code === '23505') return 'This reference already exists in this workspace.';
  if (error?.code === '42501') return 'Your role does not allow this action.';
  if (error?.code === '23514' || error?.code === '22P02' || error?.code === '22003') {
    return 'One or more values are invalid. Check the form and try again.';
  }
  if (error instanceof TypeError) return 'Could not reach Supabase. Check your connection and try again.';
  return error?.message || 'The request failed. Please try again.';
}
