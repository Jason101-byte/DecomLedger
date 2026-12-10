export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
export const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
export const hasSupabase = Boolean(supabaseUrl && supabaseKey);

export function credentials() {
  if (!supabaseUrl || !supabaseKey) {
    throw new Error('Connect Supabase to use live accounts and records.');
  }
  return [supabaseUrl, supabaseKey] as const;
}
