'use client';

import { createBrowserClient } from '@supabase/ssr';
import type { Database } from './database.types';
import { credentials } from './config';

export function browserClient() {
  return createBrowserClient<Database>(...credentials());
}
