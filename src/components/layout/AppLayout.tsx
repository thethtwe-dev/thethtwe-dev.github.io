import { Search } from 'lucide-react';
import { useCallback, useEffect } from 'react';
import { Link, Outlet, ScrollRestoration, useLocation, useNavigate } from 'react-router-dom';

import { FOCUS_SEARCH_STATE } from '@/app/search';
import { buttonVariants } from '@/components/ui/buttonVariants';
import { GitHubIcon } from '@/components/ui/GitHubIcon';
import { siteConfig } from '@/config/site';
import { cn } from '@/utils/cn';

import { PrivacyBadge } from './PrivacyBadge';
import { ThemeToggle } from './ThemeToggle';

const CURRENT_YEAR = new Date().getFullYear();

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.isContentEditable ||
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement
  );
}

/** Navigate home (keeping any active filters) and focus the tool search input. */
function useOpenSearch(): () => void {
  const navigate = useNavigate();
  const location = useLocation();
  const onHome = location.pathname === '/';

  return useCallback(() => {
    void navigate(
      { pathname: '/', search: onHome ? location.search : '' },
      { state: FOCUS_SEARCH_STATE, replace: onHome },
    );
  }, [navigate, onHome, location.search]);
}

function Logo() {
  return (
    <Link
      to="/"
      className="group flex items-center gap-2.5 rounded-md font-semibold tracking-tight text-fg"
      aria-label={`${siteConfig.name} — home`}
    >
      <span
        aria-hidden="true"
        className="grid size-7 place-items-center rounded-md border border-border bg-surface font-mono text-[11px] font-bold text-accent transition-colors group-hover:border-accent/50"
      >
        &gt;_
      </span>
      <span>
        ThetHtwe<span className="text-fg-muted"> Tools</span>
      </span>
    </Link>
  );
}

function SiteHeader() {
  const openSearch = useOpenSearch();

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const isSlash = event.key === '/' && !event.metaKey && !event.ctrlKey && !event.altKey;
      const isModK = event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey);
      if (!isModK && (!isSlash || isTypingTarget(event.target))) return;
      event.preventDefault();
      openSearch();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [openSearch]);

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-canvas/80 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-4 sm:px-6">
        <Logo />
        <nav aria-label="Main" className="ml-auto flex items-center gap-1">
          <button
            type="button"
            onClick={openSearch}
            className={cn(
              buttonVariants({ variant: 'outline', size: 'sm' }),
              'mr-1 h-8 gap-2 text-fg-muted sm:w-48 sm:justify-start',
            )}
            aria-label="Search tools"
          >
            <Search aria-hidden="true" />
            <span className="hidden sm:inline">Search tools…</span>
            <kbd className="ml-auto hidden rounded border border-border bg-surface-muted px-1.5 font-mono text-[10px] text-fg-subtle sm:inline">
              /
            </kbd>
          </button>
          <a
            href={siteConfig.github.profileUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub profile (opens in a new tab)"
            title="GitHub"
            className={buttonVariants({ variant: 'ghost', size: 'icon' })}
          >
            <GitHubIcon />
          </a>
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}

function SiteFooter() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 px-4 py-8 text-sm text-fg-muted sm:flex-row sm:justify-between sm:px-6">
        <PrivacyBadge />
        <div className="flex items-center gap-4">
          <span>
            © {CURRENT_YEAR} {siteConfig.name}
          </span>
          <a
            href={siteConfig.github.repoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded transition-colors hover:text-fg"
          >
            <GitHubIcon className="size-3.5" />
            Source
          </a>
        </div>
      </div>
    </footer>
  );
}

export function AppLayout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only z-50 rounded-md bg-accent px-3 py-2 text-sm font-medium text-accent-fg focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Skip to content
      </a>
      <SiteHeader />
      <main id="main" className="flex-1">
        <Outlet />
      </main>
      <SiteFooter />
      <ScrollRestoration />
    </div>
  );
}
