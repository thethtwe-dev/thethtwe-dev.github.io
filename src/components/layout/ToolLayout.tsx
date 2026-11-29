import { ChevronRight, LoaderCircle } from 'lucide-react';
import { type ReactNode, Suspense } from 'react';
import { Link } from 'react-router-dom';

import { Badge } from '@/components/ui/Badge';
import { siteConfig } from '@/config/site';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { TOOL_CATEGORIES } from '@/tools/categories';
import type { ToolDefinition } from '@/tools/types';

import { PrivacyBadge } from './PrivacyBadge';

export interface ToolLayoutProps {
  tool: ToolDefinition;
  children: ReactNode;
}

function ToolLoading() {
  return (
    <div role="status" className="flex items-center gap-2 py-16 text-sm text-fg-muted">
      <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
      Loading tool…
    </div>
  );
}

/** Standard frame for every tool page: breadcrumb, title, description, privacy badge. */
export function ToolLayout({ tool, children }: ToolLayoutProps) {
  useDocumentTitle(`${tool.name} · ${siteConfig.name}`);
  const category = TOOL_CATEGORIES[tool.category];
  const Icon = tool.icon;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      <nav aria-label="Breadcrumb">
        <ol className="flex flex-wrap items-center gap-1.5 text-sm text-fg-muted">
          <li>
            <Link to="/" className="rounded transition-colors hover:text-fg">
              Tools
            </Link>
          </li>
          <li aria-hidden="true">
            <ChevronRight className="size-3.5 text-fg-subtle" />
          </li>
          <li>
            <Link
              to={{ pathname: '/', search: `?category=${category.id}` }}
              className="rounded transition-colors hover:text-fg"
            >
              {category.label}
            </Link>
          </li>
          <li aria-hidden="true">
            <ChevronRight className="size-3.5 text-fg-subtle" />
          </li>
          <li aria-current="page" className="font-medium text-fg">
            {tool.name}
          </li>
        </ol>
      </nav>

      <header className="mt-6 flex flex-col gap-4 border-b border-border pb-6 md:flex-row md:items-start md:justify-between">
        <div className="flex items-start gap-4">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-border bg-surface text-accent">
            <Icon aria-hidden="true" className="size-5" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold tracking-tight text-fg sm:text-3xl">
                {tool.name}
              </h1>
              {tool.status && (
                <Badge variant="outline" className="capitalize">
                  {tool.status}
                </Badge>
              )}
            </div>
            <p className="mt-1.5 max-w-2xl text-pretty text-fg-muted">{tool.description}</p>
          </div>
        </div>
        <PrivacyBadge className="self-start" />
      </header>

      <div className="mt-8">
        <Suspense fallback={<ToolLoading />}>{children}</Suspense>
      </div>
    </div>
  );
}
