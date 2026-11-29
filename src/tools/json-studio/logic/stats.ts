import { utf8Encode } from '@/utils/encoding';

import type { JsonNode } from './parse';

export interface JsonStats {
  /** UTF-8 size of the input text. */
  bytes: number;
  type: JsonNode['type'];
  /** Key count for objects, length for arrays, otherwise null. */
  size: number | null;
  /** Container nesting depth: scalars 0, `{}` / `[]` 1, `{"a":[]}` 2. */
  depth: number;
}

function depthOf(node: JsonNode): number {
  let max = 0;
  const stack: [JsonNode, number][] = [[node, 0]];
  for (let item = stack.pop(); item; item = stack.pop()) {
    const [current, level] = item;
    if (current.type === 'object' || current.type === 'array') {
      const next = level + 1;
      max = Math.max(max, next);
      const children =
        current.type === 'object' ? current.entries.map((entry) => entry.value) : current.items;
      for (const child of children) stack.push([child, next]);
    }
  }
  return max;
}

export function computeStats(text: string, node: JsonNode): JsonStats {
  return {
    bytes: utf8Encode(text).length,
    type: node.type,
    size:
      node.type === 'object'
        ? node.entries.length
        : node.type === 'array'
          ? node.items.length
          : null,
    depth: depthOf(node),
  };
}
