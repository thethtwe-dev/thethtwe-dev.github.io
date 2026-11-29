import { ArrowLeft } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';

import { buttonVariants } from '@/components/ui/buttonVariants';
import { siteConfig } from '@/config/site';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function NotFoundPage() {
  useDocumentTitle(`Page not found · ${siteConfig.name}`);
  const { pathname } = useLocation();

  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center sm:py-32">
      <p className="font-mono text-sm text-accent">404</p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight text-fg sm:text-4xl">
        Page not found
      </h1>
      <p className="mt-4 text-pretty text-fg-muted">
        Nothing lives at{' '}
        <code className="rounded-md border border-border bg-surface-muted px-1.5 py-0.5 font-mono text-sm break-all text-fg">
          {pathname}
        </code>
        . It may have moved, or the tool hasn’t shipped yet.
      </p>
      <Link to="/" className={buttonVariants({ variant: 'primary', className: 'mt-8' })}>
        <ArrowLeft aria-hidden="true" />
        Back to all tools
      </Link>
    </div>
  );
}
