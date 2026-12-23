import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { SiteHeader } from '@/components/layout/SiteHeader';
import '@/styles/globals.css';

export const metadata: Metadata = {
  title: {
    default: 'Pathly — Structured Tech Learning Roadmaps',
    template: '%s | Pathly',
  },
  description:
    'Discover technology fields, follow curated career roadmaps, verify learning resources, and track real progress.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <SiteHeader />
        <main className="container main-content">{children}</main>
        <footer className="site-footer">
          <div className="container">
            Pathly — Structured guidance for university students and self-learners.
          </div>
        </footer>
      </body>
    </html>
  );
}
