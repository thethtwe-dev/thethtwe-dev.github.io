import { Braces, Dices, KeyRound } from 'lucide-react';
import { describe, expect, it } from 'vitest';

import { TOOL_CATEGORIES, TOOL_CATEGORY_LIST, isToolCategory } from './categories';
import {
  countToolsByCategory,
  getToolBySlug,
  getToolsByCategory,
  searchTools,
  toolRegistry,
  validateRegistry,
} from './registry';
import type { ToolDefinition } from './types';

const load: ToolDefinition['load'] = () => Promise.resolve({ default: () => null });

const fixtures: readonly ToolDefinition[] = [
  {
    slug: 'password-generator',
    name: 'Password Generator',
    description: 'Generate strong random passwords.',
    category: 'generators',
    icon: KeyRound,
    keywords: ['passphrase', 'secure'],
    load,
  },
  {
    slug: 'uuid-generator',
    name: 'UUID Generator',
    description: 'Generate RFC 9562 UUIDs.',
    category: 'generators',
    icon: Dices,
    keywords: ['guid'],
    load,
  },
  {
    slug: 'json-formatter',
    name: 'JSON Formatter',
    description: 'Pretty-print and validate JSON.',
    category: 'formatting',
    icon: Braces,
    keywords: ['beautify', 'minify'],
    load,
  },
];

describe('toolRegistry', () => {
  it('is a valid registry (unique kebab-case slugs, names, descriptions)', () => {
    expect(validateRegistry(toolRegistry)).toEqual([]);
  });

  it('only references known categories', () => {
    for (const tool of toolRegistry) {
      expect(isToolCategory(tool.category)).toBe(true);
    }
  });

  it('lazy-loads a component for every registered tool', async () => {
    for (const tool of toolRegistry) {
      const module = await tool.load();
      expect(typeof module.default).toBe('function');
    }
  });

  it('registers the Secret Generator', () => {
    expect(getToolBySlug('secret-generator')?.name).toBe('Secret Generator');
  });
});

describe('categories', () => {
  it('lists every category once, in display order, with matching ids', () => {
    expect(TOOL_CATEGORY_LIST.map((category) => category.id)).toEqual(Object.keys(TOOL_CATEGORIES));
    for (const [key, meta] of Object.entries(TOOL_CATEGORIES)) {
      expect(meta.id).toBe(key);
    }
  });

  it('narrows unknown values with isToolCategory', () => {
    expect(isToolCategory('generators')).toBe(true);
    expect(isToolCategory('toString')).toBe(false);
    expect(isToolCategory(null)).toBe(false);
  });
});

describe('registry helpers', () => {
  it('getToolBySlug finds a tool or returns undefined', () => {
    expect(getToolBySlug('json-formatter', fixtures)?.name).toBe('JSON Formatter');
    expect(getToolBySlug('missing', fixtures)).toBeUndefined();
    expect(getToolBySlug('anything')).toBeUndefined();
  });

  it('getToolsByCategory filters by category', () => {
    expect(getToolsByCategory('generators', fixtures).map((tool) => tool.slug)).toEqual([
      'password-generator',
      'uuid-generator',
    ]);
    expect(getToolsByCategory('text', fixtures)).toEqual([]);
  });

  it('countToolsByCategory includes zero counts for empty categories', () => {
    const counts = countToolsByCategory(fixtures);
    expect(counts.generators).toBe(2);
    expect(counts.formatting).toBe(1);
    expect(counts.text).toBe(0);
  });

  it('searchTools matches name, keywords and category, requiring every term', () => {
    const slugs = (query: string) => searchTools(query, fixtures).map((tool) => tool.slug);
    expect(slugs('')).toHaveLength(3);
    expect(slugs('  JSON ')).toEqual(['json-formatter']);
    expect(slugs('guid')).toEqual(['uuid-generator']);
    expect(slugs('generators secure')).toEqual(['password-generator']);
    expect(slugs('nonexistent')).toEqual([]);
  });

  it('validateRegistry reports bad and duplicate slugs', () => {
    const [first] = fixtures;
    if (!first) throw new Error('fixture missing');
    const problems = validateRegistry([first, { ...first }, { ...first, slug: 'Bad_Slug' }]);
    expect(problems).toEqual([
      '"password-generator": duplicate slug',
      '"Bad_Slug": slug must be lowercase kebab-case',
    ]);
  });
});
