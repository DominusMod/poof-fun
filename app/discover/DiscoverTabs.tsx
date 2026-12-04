'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const TABS = [
  { href: '/discover/trending', label: 'Trending' },
  { href: '/discover/new', label: 'New' },
  { href: '/discover/mainstream', label: 'Mainstream' },
] as const;

/**
 * Discover tab bar — Trending / New / Mainstream on one line,
 * rendered above the token lists so users can switch before content loads.
 */
export default function DiscoverTabs() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Discover"
      className="mb-6 flex gap-1 rounded-lg border p-1"
      style={{ borderColor: 'var(--line)', background: 'var(--bg-2)' }}
    >
      {TABS.map((t) => {
        const active = pathname === t.href || pathname.startsWith(t.href + '/');
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={active ? 'page' : undefined}
            className="flex-1 whitespace-nowrap rounded-md px-3 py-1.5 text-center text-[13px] font-semibold"
            style={
              active
                ? {
                    color: 'var(--text)',
                    background: 'var(--surface-2)',
                    boxShadow: 'inset 0 0 0 1px var(--line-2)',
                  }
                : { color: 'var(--text-2)' }
            }
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
