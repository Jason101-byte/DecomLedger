'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { loadWorkspace } from '@/lib/workspace';
import { recoveryCookie, selectWorkspace, workspaceCookie } from '@/lib/auth';
import { readableError, textValue } from '@/lib/data';
import { serverClient } from '@/lib/supabase/server';

export async function switchWorkspace(_message: string, form: FormData) {
  const { workspaces } = await loadWorkspace();
  const id = textValue(form, 'workspace');
  if (!workspaces.some(workspace => workspace.id === id)) return 'That workspace is unavailable.';
  await selectWorkspace(id);
  redirect('/workspace');
}

export async function signOut() {
  const supabase = await serverClient();
  const { error } = await supabase.auth.signOut({ scope: 'local' });
  if (error) return readableError(error);
  const store = await cookies();
  store.delete(workspaceCookie);
  store.delete(recoveryCookie);
  redirect('/sign-in');
}
