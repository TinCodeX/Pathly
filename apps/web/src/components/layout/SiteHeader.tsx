import Link from 'next/link';

const NAV_ITEMS = [
  { label: 'Explore', href: '/explore' },
  { label: 'Roadmaps', href: '/roadmaps' },
  { label: 'Resources', href: '/resources' },
  { label: 'Dashboard', href: '/dashboard' },
  { label: 'Admin', href: '/admin' },
] as const;

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="container site-header__inner">
        <Link href="/" className="brand" aria-label="Pathly home">
          <span className="brand__dot" aria-hidden="true" />
          <span>Pathly</span>
        </Link>

        <nav className="nav" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => (
            <Link key={item.label} href={item.href}>
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="header-actions">
          <Link href="/login" className="btn btn--secondary btn--sm">
            Sign in
          </Link>
          <Link href="/register" className="btn btn--primary btn--sm">
            Sign up
          </Link>
        </div>
      </div>
    </header>
  );
}
