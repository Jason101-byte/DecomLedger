'use client';

import Link from 'next/link';

export default function WorkspaceError({ reset }: { reset: () => void }) {
  return (
    <section className="panel">
      <h1 className="text-xl font-semibold">Workspace temporarily unavailable</h1>
      <p role="alert" className="text-muted">The workspace could not load. Try again or return to the overview.</p>
      <div className="actions">
        <button type="button" onClick={reset} className="action action-primary">Try again</button>
        <Link href="/workspace" className="action">Workspace overview</Link>
      </div>
    </section>
  );
}
