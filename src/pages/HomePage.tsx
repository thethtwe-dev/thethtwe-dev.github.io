import { ArrowUpRight, Check, Search, SearchX } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';

import { isFocusSearchState, TOOL_SEARCH_INPUT_ID } from '@/app/search';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { buttonVariants } from '@/components/ui/buttonVariants';
import { Card } from '@/components/ui/Card';
import { GitHubIcon } from '@/components/ui/GitHubIcon';
import { siteConfig } from '@/config/site';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { isToolCategory, TOOL_CATEGORIES, TOOL_CATEGORY_LIST } from '@/tools/categories';
import {
  countToolsByCategory,
  getToolsByCategory,
  searchTools,
  toolRegistry,
} from '@/tools/registry';
import type { ToolCategory, ToolDefinition } from '@/tools/types';
import { cn } from '@/utils/cn';

const PROMISES = ['No tracking', 'No accounts', 'No uploads', 'Open source'] as const;

function Hero() {
  return (
    <section className="relative overflow-hidden border-b border-border">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-grid" />
      <div className="relative mx-auto max-w-6xl px-4 pt-16 pb-14 sm:px-6 sm:pt-24 sm:pb-20">
        <p className="font-mono text-xs text-fg-muted sm:text-sm">
          <span className="text-accent">~/tools</span> $ ls --privacy-first
        </p>
        <h1 className="mt-5 max-w-3xl text-4xl font-semibold tracking-tight text-balance text-fg sm:text-5xl">
          Developer tools that stay in <span className="text-accent">your browser</span>.
        </h1>
        <p className="mt-5 max-w-2xl text-base text-pretty text-fg-muted sm:text-lg">
          {siteConfig.description}
        </p>
        <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 font-mono text-xs text-fg-muted sm:text-sm">
          {PROMISES.map((promise) => (
            <li key={promise} className="flex items-center gap-2">
              <Check aria-hidden="true" className="size-3.5 text-accent" />
              {promise}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function ToolCard({ tool }: { tool: ToolDefinition }) {
  const Icon = tool.icon;
  return (
    <Link
      to={`/tools/${tool.slug}`}
      className="group flex h-full flex-col rounded-xl border border-border bg-surface p-5 shadow-xs transition-colors hover:border-accent/50 hover:bg-surface-muted/40"
    >
      <div className="flex items-start justify-between gap-3">
        <span className="grid size-10 place-items-center rounded-lg border border-border bg-canvas text-accent">
          <Icon aria-hidden="true" className="size-5" />
        </span>
        {tool.status ? (
          <Badge variant="accent" className="capitalize">
            {tool.status}
          </Badge>
        ) : (
          <ArrowUpRight
            aria-hidden="true"
            className="size-4 text-fg-subtle transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-accent"
          />
        )}
      </div>
      <h3 className="mt-4 font-semibold tracking-tight text-fg">{tool.name}</h3>
      <p className="mt-1.5 line-clamp-2 text-sm text-fg-muted">{tool.description}</p>
      <p className="mt-auto pt-4 font-mono text-xs text-fg-subtle">
        {TOOL_CATEGORIES[tool.category].label.toLowerCase()}/{tool.slug}
      </p>
    </Link>
  );
}

interface CategoryFilterProps {
  active: ToolCategory | null;
  counts: Record<ToolCategory, number>;
  total: number;
  onChange: (category: ToolCategory | null) => void;
}

function CategoryFilter({ active, counts, total, onChange }: CategoryFilterProps) {
  const chips: { id: ToolCategory | null; label: string; count: number }[] = [
    { id: null, label: 'All', count: total },
    ...TOOL_CATEGORY_LIST.map((category) => ({
      id: category.id,
      label: category.label,
      count: counts[category.id],
    })),
  ];

  return (
    <div
      role="group"
      aria-label="Filter by category"
      className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0"
    >
      {chips.map((chip) => {
        const isActive = chip.id === active;
        return (
          <button
            key={chip.id ?? 'all'}
            type="button"
            aria-pressed={isActive}
            onClick={() => {
              onChange(chip.id);
            }}
            className={cn(
              'inline-flex h-8 shrink-0 cursor-pointer items-center gap-2 rounded-full border px-3 text-sm transition-colors',
              isActive
                ? 'border-accent/40 bg-accent/10 text-fg'
                : 'border-border bg-surface text-fg-muted hover:border-border-strong hover:text-fg',
            )}
          >
            {chip.label}
            <span
              className={cn(
                'font-mono text-xs tabular-nums',
                isActive ? 'text-accent' : 'text-fg-subtle',
              )}
            >
              {chip.count}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function ComingSoon() {
  return (
    <div className="rounded-2xl border border-dashed border-border-strong bg-surface/40 px-5 py-10 sm:px-10 sm:py-14">
      <div className="mx-auto max-w-xl text-center">
        <Badge variant="outline" className="font-mono">
          v0 · building in public
        </Badge>
        <h3 className="mt-4 text-xl font-semibold tracking-tight text-fg">
          The first tools are on their way
        </h3>
        <p className="mt-2 text-sm text-pretty text-fg-muted">
          Every tool ships as a self-contained module that runs entirely on your device. Here’s
          what’s planned — watch the repo to follow along.
        </p>
        <a
          href={siteConfig.github.repoUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonVariants({ variant: 'outline', size: 'sm', className: 'mt-6' })}
        >
          <GitHubIcon />
          Watch on GitHub
        </a>
      </div>

      <ul className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {TOOL_CATEGORY_LIST.map((category) => {
          const Icon = category.icon;
          return (
            <li key={category.id}>
              <Card className="flex h-full items-start gap-3 p-4">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-border bg-canvas text-fg-muted">
                  <Icon aria-hidden="true" className="size-4" />
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-semibold text-fg">{category.label}</h4>
                    <Badge variant="neutral" className="px-2 py-0 font-mono text-[10px]">
                      soon
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-fg-muted">{category.description}</p>
                </div>
              </Card>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function NoResults({ onReset }: { onReset: () => void }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-border-strong px-6 py-14 text-center">
      <SearchX aria-hidden="true" className="size-8 text-fg-subtle" />
      <h3 className="mt-4 font-semibold text-fg">No tools match your filters</h3>
      <p className="mt-1 text-sm text-fg-muted">Try a different search term or category.</p>
      <Button variant="outline" size="sm" className="mt-5" onClick={onReset}>
        Clear filters
      </Button>
    </div>
  );
}

export function HomePage() {
  useDocumentTitle(`${siteConfig.name} — Privacy-first developer tools`);

  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Search text is local state, not a URL param: router navigations are async, so a
  // URL-controlled input drops keystrokes when typing fast. Category lives in the URL
  // (discrete clicks, deep-linkable from the tool breadcrumb).
  const [query, setQuery] = useState('');
  const categoryParam = searchParams.get('category');
  const activeCategory = isToolCategory(categoryParam) ? categoryParam : null;

  const counts = useMemo(() => countToolsByCategory(toolRegistry), []);
  const results = useMemo(() => {
    const scoped = activeCategory ? getToolsByCategory(activeCategory) : toolRegistry;
    return searchTools(query, scoped);
  }, [activeCategory, query]);

  // Header search button / keyboard shortcut navigates here with FOCUS_SEARCH_STATE.
  const shouldFocusSearch = isFocusSearchState(location.state);
  useEffect(() => {
    if (shouldFocusSearch) searchInputRef.current?.focus();
  }, [shouldFocusSearch, location.key]);

  function setCategory(category: ToolCategory | null) {
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        if (category) next.set('category', category);
        else next.delete('category');
        return next;
      },
      { replace: true },
    );
  }

  function resetFilters() {
    setQuery('');
    setCategory(null);
  }

  const hasTools = toolRegistry.length > 0;

  return (
    <>
      <Hero />

      <section
        aria-labelledby="tools-heading"
        className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <h2 id="tools-heading" className="font-mono text-sm text-fg-muted">
            <span className="text-fg-subtle">//</span> tools{' '}
            <span className="text-fg tabular-nums">{toolRegistry.length}</span>
          </h2>
          <div className="relative w-full sm:w-80">
            <label htmlFor={TOOL_SEARCH_INPUT_ID} className="sr-only">
              Search tools
            </label>
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-fg-subtle"
            />
            <input
              ref={searchInputRef}
              id={TOOL_SEARCH_INPUT_ID}
              type="search"
              value={query}
              onChange={(event) => {
                setQuery(event.currentTarget.value);
              }}
              placeholder="Search tools…"
              autoComplete="off"
              spellCheck={false}
              className="h-10 w-full rounded-lg border border-border bg-surface pr-3 pl-9 text-sm text-fg shadow-xs transition-colors placeholder:text-fg-subtle hover:border-border-strong focus-visible:border-accent"
            />
          </div>
        </div>

        <div className="mt-5">
          <CategoryFilter
            active={activeCategory}
            counts={counts}
            total={toolRegistry.length}
            onChange={setCategory}
          />
        </div>

        <div className="mt-8">
          {!hasTools ? (
            <ComingSoon />
          ) : results.length === 0 ? (
            <NoResults onReset={resetFilters} />
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {results.map((tool) => (
                <li key={tool.slug}>
                  <ToolCard tool={tool} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </>
  );
}
