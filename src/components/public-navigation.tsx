'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import { Brand } from './brand';

export function PublicNavigation() {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  return (
    <header className="border-b border-line" onKeyDown={event => {
      if (event.key === 'Escape' && open) {
        setOpen(false);
        toggle.current?.focus();
      }
    }}>
      <div className="mx-auto flex min-h-17 w-[min(100%-2rem,80rem)] flex-wrap items-center justify-between gap-x-3 md:min-h-19">
        <Brand className="text-xl md:text-2xl" />
        <button ref={toggle} type="button" className="action md:hidden" aria-expanded={open} aria-controls="public-navigation" onClick={() => setOpen(!open)}>
          {open ? 'Close menu' : 'Menu'}
        </button>
        <nav id="public-navigation" aria-label="Main navigation" className={`${open ? 'flex' : 'hidden'} w-full flex-wrap items-center gap-4 pb-4 text-sm md:flex md:w-auto md:gap-6 md:pb-0`}>
          <Link href="#product" onClick={() => setOpen(false)}>Product</Link>
          <Link href="#workflow" onClick={() => setOpen(false)}>Workflow</Link>
          <Link href="/sign-in" onClick={() => setOpen(false)}>Sign in</Link>
          <Link href="/register" className="action action-primary" onClick={() => setOpen(false)}>Create account</Link>
        </nav>
      </div>
    </header>
  );
}
