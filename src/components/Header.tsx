'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { GoogleAuth } from './GoogleAuth';

export function Header() {
  const pathname = usePathname();

  return (
    <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto px-4 h-14 flex items-center justify-between">
        <div className="flex items-center gap-6">
          <Link href="/" className="font-semibold text-lg">
            Flow Journal
          </Link>
          <nav className="hidden sm:flex items-center gap-4">
            <Link
              href="/app"
              className={`text-sm transition-colors hover:text-foreground/80 ${
                pathname === '/app' ? 'text-foreground' : 'text-foreground/60'
              }`}
            >
              Workspace
            </Link>
            <Link
              href="/pricing"
              className={`text-sm transition-colors hover:text-foreground/80 ${
                pathname === '/pricing' ? 'text-foreground' : 'text-foreground/60'
              }`}
            >
              Pricing
            </Link>
          </nav>
        </div>
        <GoogleAuth />
      </div>
    </header>
  );
}
