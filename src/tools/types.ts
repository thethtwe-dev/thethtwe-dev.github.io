import type { LucideIcon } from 'lucide-react';
import type { ComponentType } from 'react';

/**
 * Tool categories. Adding a category is a two-step change:
 * 1. add the id here, 2. add its metadata in `categories.ts` (enforced by the compiler).
 */
export type ToolCategory =
  | 'generators'
  | 'security'
  | 'encoding'
  | 'formatting'
  | 'converters'
  | 'text'
  | 'files'
  | 'calculators';

export interface ToolCategoryMeta {
  readonly id: ToolCategory;
  readonly label: string;
  readonly description: string;
  readonly icon: LucideIcon;
}

/** Optional lifecycle label rendered as a badge on cards. */
export type ToolStatus = 'new' | 'beta';

/** Lazy loader for a tool page. The module's default export is the tool's root component. */
export type ToolLoader = () => Promise<{ default: ComponentType }>;

export interface ToolDefinition {
  /**
   * URL slug: lowercase kebab-case, globally unique, identical to the tool's folder name
   * (`src/tools/<slug>/`). The tool is served at `/tools/<slug>`.
   */
  readonly slug: string;
  /** Display name, Title Case, e.g. "Password Generator". */
  readonly name: string;
  /** One sentence, ≤ 120 chars, shown on cards and in the tool header. */
  readonly description: string;
  readonly category: ToolCategory;
  readonly icon: LucideIcon;
  /** Extra lowercase search terms (synonyms, acronyms) — the name and description are already searched. */
  readonly keywords: readonly string[];
  readonly status?: ToolStatus;
  /** Code-split entry: `() => import('./ToolName')`. Never import the component eagerly. */
  readonly load: ToolLoader;
}
