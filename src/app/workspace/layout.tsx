import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { WorkspaceNavigation, WorkspaceScope } from '@/components/workspace/navigation';
import { hasSupabase } from '@/lib/supabase/config';
import { loadWorkspace } from '@/lib/workspace';

export const metadata: Metadata = {
  title: 'Workspace',
  robots: { index: false, follow: false },
};

export default async function WorkspaceLayout({ children }: { children: ReactNode }) {
  await connection();
  if (!hasSupabase) redirect('/sign-in');
  const { active, accountName, workspaces } = await loadWorkspace();

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[14rem_minmax(0,1fr)]">
      <WorkspaceNavigation />
      <div className="min-w-0">
        <WorkspaceScope active={active} accountName={accountName} workspaces={workspaces} />
        <main id="main" className="grid min-w-0 gap-4.5 p-4 text-sm md:p-7">{children}</main>
      </div>
    </div>
  );
}
