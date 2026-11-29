import { RotateCw, TriangleAlert } from 'lucide-react';
import { useEffect } from 'react';
import { isRouteErrorResponse, Link, useRouteError } from 'react-router-dom';

import { Button } from '@/components/ui/Button';
import { buttonVariants } from '@/components/ui/buttonVariants';
import { siteConfig } from '@/config/site';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useOnline } from '@/hooks/useOnline';

import { NotFoundPage } from './NotFoundPage';

/**
 * Route error boundary. Most likely causes in production: a stale lazy chunk after a redeploy
 * (a reload fixes it), or being offline in a tool that was never opened on this device (only
 * visited tools are cached by the service worker). Errors are logged locally only.
 */
export function ErrorPage() {
  const error = useRouteError();
  const online = useOnline();
  useDocumentTitle(`${online ? 'Something went wrong' : 'You’re offline'} · ${siteConfig.name}`);

  useEffect(() => {
    console.error(error);
  }, [error]);

  if (isRouteErrorResponse(error) && error.status === 404) {
    return <NotFoundPage />;
  }

  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-24 text-center sm:py-32">
      <TriangleAlert aria-hidden="true" className="size-8 text-danger" />
      <h1 className="mt-4 text-3xl font-semibold tracking-tight text-fg">
        {online ? 'Something went wrong' : 'You’re offline'}
      </h1>
      <p className="mt-4 text-pretty text-fg-muted">
        {online
          ? 'This page failed to load. If the site was just updated, reloading usually fixes it.'
          : 'This tool hasn’t been opened on this device yet, so it isn’t available offline. Tools you’ve used before still work — reconnect to load this one.'}
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button
          variant="primary"
          onClick={() => {
            window.location.reload();
          }}
        >
          <RotateCw aria-hidden="true" />
          Reload
        </Button>
        <Link to="/" className={buttonVariants({ variant: 'outline' })}>
          Back to all tools
        </Link>
      </div>
    </div>
  );
}
