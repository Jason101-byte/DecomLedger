import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'DecomLedger', template: '%s · DecomLedger' },
  description: 'An assurance workspace for upstream abandonment funding and supporting evidence.',
  icons: { icon: '/brand/mark.svg' },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a className="skip" href="#main">Skip to main</a>
        {children}
      </body>
    </html>
  );
}
