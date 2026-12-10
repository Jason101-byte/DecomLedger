import Link from 'next/link';

export default function NotFound() {
  return (
    <main id="main" className="mx-auto grid max-w-xl gap-4 px-5 py-14">
      <h1 className="text-3xl font-semibold">Page unavailable</h1>
      <p className="text-muted">Check the link or choose where to go next.</p>
      <div className="actions">
        <Link href="/" className="action action-primary">DecomLedger home</Link>
        <Link href="/workspace" className="action">Workspace overview</Link>
      </div>
    </main>
  );
}
