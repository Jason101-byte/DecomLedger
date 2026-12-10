import { cache } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { requireUser, workspaceCookie } from './auth';
import { unwrap } from './data';
import { serverClient } from './supabase/server';

export const loadWorkspace = cache(async () => {
  const user = await requireUser();
  const supabase = await serverClient();
  const store = await cookies();
  const [workspaceResult, memberResult] = await Promise.all([
    supabase.from('workspaces').select('id,name').order('created_at').order('id'),
    supabase.from('workspace_members').select('workspace_id,role').eq('user_id', user.id),
  ]);
  const memberships = new Map(unwrap(memberResult).map(row => [row.workspace_id, row.role]));
  const workspaces = unwrap(workspaceResult).filter(workspace => memberships.has(workspace.id));
  const active = workspaces.find(workspace => workspace.id === store.get(workspaceCookie)?.value) ?? workspaces[0];
  if (!active) redirect('/workspace-setup');

  const role = memberships.get(active.id)!;
  const fullName: unknown = user.user_metadata?.full_name;
  return {
    supabase, workspaces, active, role, userId: user.id,
    email: user.email ?? '',
    accountName: typeof fullName === 'string' && fullName ? fullName : user.email ?? 'Account',
    canWrite: role === 'owner' || role === 'reviewer',
  };
});

export type Workspace = Awaited<ReturnType<typeof loadWorkspace>>;
