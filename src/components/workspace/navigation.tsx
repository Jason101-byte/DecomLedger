'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useActionState, useRef, useState } from 'react';
import { signOut, switchWorkspace } from '@/app/workspace/actions';
import { Brand } from '@/components/brand';

const navigation = [
  ['Overview', '/workspace'],
  ['Funding & obligations', '/workspace/funding'],
  ['Well register', '/workspace/wells'],
  ['Asset recovery', '/workspace/recovery'],
  ['Evidence & imports', '/workspace/imports'],
  ['Reports', '/workspace/reports'],
  ['Settings', '/workspace/settings'],
] as const;

export function WorkspaceNavigation() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);

  return (
    <aside
      className="min-w-0 bg-rail text-rail-text"
      onKeyDown={event => {
        if (event.key === 'Escape' && open) {
          setOpen(false);
          toggle.current?.focus();
        }
      }}
    >
      <div className="flex min-h-15 items-center justify-between gap-2 px-4 lg:border-b lg:border-white/12">
        <Brand inverse className="text-lg" />
        <button
          type="button" ref={toggle} className="action border-rail-muted bg-transparent text-rail-text hover:bg-white/10 lg:hidden"
          aria-controls="workspace-navigation" aria-expanded={open} onClick={() => setOpen(!open)}
        >
          {open ? 'Close menu' : 'Menu'}
        </button>
      </div>
      <nav id="workspace-navigation" aria-label="Workspace" className={`${open ? 'grid' : 'hidden'} gap-1 p-3 lg:grid`}>
        {navigation.map(([label, path]) => {
          const current = pathname === path || (path !== '/workspace' && pathname.startsWith(`${path}/`));
          return (
            <Link
              key={path} href={path} onClick={() => setOpen(false)} aria-current={current ? 'page' : undefined}
              className="rounded px-3 py-2.5 text-sm hover:bg-white/10 aria-[current=page]:border-l-2 aria-[current=page]:border-copper-light aria-[current=page]:bg-white/10"
            >{label}</Link>
          );
        })}
      </nav>
    </aside>
  );
}

type WorkspaceOption = { id: string; name: string };

export function WorkspaceScope({ active, accountName, workspaces }: {
  active: WorkspaceOption; accountName: string; workspaces: WorkspaceOption[];
}) {
  const [switchMessage, switchAction, switching] = useActionState(switchWorkspace, '');
  const [signOutMessage, signOutAction, signingOut] = useActionState(signOut, '');
  return (
    <header className="flex min-h-15 flex-wrap items-center justify-between gap-2.5 border-b border-line bg-white px-4 py-2 text-sm md:px-7">
      <form action={switchAction} className="actions" key={active.id}>
        <label htmlFor="workspace-select" className="text-xs font-medium text-muted">Workspace</label>
        <select
          id="workspace-select" className="form-control max-w-52 truncate" name="workspace" defaultValue={active.id}
          disabled={switching || workspaces.length < 2} onChange={event => event.currentTarget.form?.requestSubmit()}
        >
          {workspaces.map(workspace => <option key={workspace.id} value={workspace.id}>{workspace.name}</option>)}
        </select>
        <noscript>{workspaces.length > 1 && <button type="submit" className="action">Switch workspace</button>}</noscript>
        {switchMessage && <p role="alert" className="text-danger">{switchMessage}</p>}
      </form>
      <div className="actions">
        <span className="max-w-48 truncate text-muted">{accountName}</span>
        <form action={signOutAction}>
          <button className="action" type="submit" disabled={signingOut}>{signingOut ? 'Signing out…' : 'Sign out'}</button>
          {signOutMessage && <p role="alert" className="text-danger">{signOutMessage}</p>}
        </form>
      </div>
    </header>
  );
}
