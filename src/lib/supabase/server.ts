import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import type { Database } from './database.types';
import { credentials } from './config';

export async function serverClient() {
  const store = await cookies();
  return createServerClient<Database>(...credentials(), {
    cookies: {
      getAll: () => store.getAll(),
      setAll(changes) {
        try {
          changes.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // The proxy refreshes session cookies for read-only Server Components.
        }
      },
    },
  });
}
