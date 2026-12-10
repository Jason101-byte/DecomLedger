import type { Metadata } from 'next';
import { Heading } from '@/components/workspace/presentation';
import { RenameWorkspace } from '@/components/workspace/record-actions';
import { loadWorkspace } from '@/lib/workspace';

export const metadata: Metadata = { title: 'Settings' };

export default async function SettingsPage() {
  const { email, role, active } = await loadWorkspace();

  return (
    <>
      <Heading title="Settings" caption="Manage your account and workspace preferences." />
      <section className="panel">
        <h2>Account</h2>
        <p>{email}</p>
        <p className="text-xs text-muted">Workspace role: {role}</p>
      </section>
      <section className="panel">
        <h2>Workspace</h2>
        <p>{active.name}</p>
        {role === 'owner' && <div className="actions"><RenameWorkspace workspace={active.id} name={active.name} /></div>}
      </section>
    </>
  );
}
