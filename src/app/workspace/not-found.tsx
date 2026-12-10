import Link from 'next/link';

export default function RecordNotFound() {
  return (
    <section className="panel">
      <h1 className="text-xl font-semibold">Record unavailable</h1>
      <p className="text-muted">Find records in the selected workspace’s registers.</p>
      <div className="actions">
        <Link href="/workspace/funding" className="action">Funding register</Link>
        <Link href="/workspace/wells" className="action">Well register</Link>
      </div>
    </section>
  );
}
