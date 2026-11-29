import { base64EncoderTool } from './base64-encoder/meta';
import { TOOL_CATEGORIES } from './categories';
import { colorToolsTool } from './color-tools/meta';
import { hashGeneratorTool } from './hash-generator/meta';
import { imageOptimizerTool } from './image-optimizer/meta';
import { invoiceMakerTool } from './invoice-maker/meta';
import { jsonStudioTool } from './json-studio/meta';
import { jwtInspectorTool } from './jwt-inspector/meta';
import { notepadTool } from './notepad/meta';
import { pdfStudioTool } from './pdf-studio/meta';
import { percentageCalculatorTool } from './percentage-calculator/meta';
import { qrGeneratorTool } from './qr-generator/meta';
import { regexTesterTool } from './regex-tester/meta';
import { secretGeneratorTool } from './secret-generator/meta';
import { textDiffTool } from './text-diff/meta';
import { timestampConverterTool } from './timestamp-converter/meta';
import { unitConverterTool } from './unit-converter/meta';
import { wordCounterTool } from './word-counter/meta';
import { zawgyiUnicodeTool } from './zawgyi-unicode/meta';
import type { ToolCategory, ToolDefinition } from './types';

/**
 * Central tool registry — the single source of truth for routing (`/tools/:slug`),
 * the home page grid and search. Register each tool's definition here; see
 * CLAUDE.md → "Adding a new tool".
 */
export const toolRegistry: readonly ToolDefinition[] = [
  secretGeneratorTool,
  jwtInspectorTool,
  hashGeneratorTool,
  jsonStudioTool,
  qrGeneratorTool,
  timestampConverterTool,
  textDiffTool,
  regexTesterTool,
  imageOptimizerTool,
  pdfStudioTool,
  wordCounterTool,
  zawgyiUnicodeTool,
  unitConverterTool,
  invoiceMakerTool,
  base64EncoderTool,
  colorToolsTool,
  percentageCalculatorTool,
  notepadTool,
];

/** Lowercase kebab-case: `json-formatter`, `uuid-v4`. */
export const TOOL_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function getToolBySlug(
  slug: string,
  tools: readonly ToolDefinition[] = toolRegistry,
): ToolDefinition | undefined {
  return tools.find((tool) => tool.slug === slug);
}

export function getToolsByCategory(
  category: ToolCategory,
  tools: readonly ToolDefinition[] = toolRegistry,
): ToolDefinition[] {
  return tools.filter((tool) => tool.category === category);
}

export function countToolsByCategory(
  tools: readonly ToolDefinition[] = toolRegistry,
): Record<ToolCategory, number> {
  const counts = Object.fromEntries(Object.keys(TOOL_CATEGORIES).map((id) => [id, 0])) as Record<
    ToolCategory,
    number
  >;
  for (const tool of tools) counts[tool.category] += 1;
  return counts;
}

/**
 * Case-insensitive search across name, slug, description, keywords and category label.
 * Every whitespace-separated term must match. An empty query returns all tools.
 */
export function searchTools(
  query: string,
  tools: readonly ToolDefinition[] = toolRegistry,
): ToolDefinition[] {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (terms.length === 0) return [...tools];

  return tools.filter((tool) => {
    const haystack = [
      tool.name,
      tool.slug,
      tool.description,
      TOOL_CATEGORIES[tool.category].label,
      ...tool.keywords,
    ]
      .join(' ')
      .toLowerCase();
    return terms.every((term) => haystack.includes(term));
  });
}

/**
 * Check registry invariants. Returns human-readable problems; an empty array means valid.
 * Enforced by `registry.test.ts`, so a bad registration fails `npm run check`.
 */
export function validateRegistry(tools: readonly ToolDefinition[] = toolRegistry): string[] {
  const problems: string[] = [];
  const seen = new Set<string>();

  for (const tool of tools) {
    if (!TOOL_SLUG_PATTERN.test(tool.slug)) {
      problems.push(`"${tool.slug}": slug must be lowercase kebab-case`);
    }
    if (seen.has(tool.slug)) {
      problems.push(`"${tool.slug}": duplicate slug`);
    }
    seen.add(tool.slug);
    if (tool.name.trim() === '') {
      problems.push(`"${tool.slug}": name is required`);
    }
    if (tool.description.trim() === '') {
      problems.push(`"${tool.slug}": description is required`);
    }
  }

  return problems;
}
