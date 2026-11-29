import { Download } from 'lucide-react';
import { useMemo, useState } from 'react';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { CodeBlock } from '@/components/ui/CodeBlock';
import { type Option, OptionGroup } from '@/components/ui/OptionGroup';
import { Toggle } from '@/components/ui/Toggle';
import { downloadText } from '@/utils/download';

import { formatJson, type IndentStyle } from '../logic/format';
import type { JsonNode } from '../logic/parse';
import { EmptyOutput } from './EmptyOutput';

type Mode = 'pretty' | 'minify';

const INDENT_OPTIONS: readonly Option<IndentStyle>[] = [
  { value: '2', label: '2 spaces' },
  { value: '4', label: '4 spaces' },
  { value: 'tab', label: 'Tab' },
];

const MODE_OPTIONS: readonly Option<Mode>[] = [
  { value: 'pretty', label: 'Pretty' },
  { value: 'minify', label: 'Minify' },
];

export function FormatPanel({ node }: { node: JsonNode | null }) {
  const [indent, setIndent] = useState<IndentStyle>('2');
  const [mode, setMode] = useState<Mode>('pretty');
  const [sortKeys, setSortKeys] = useState(false);

  const output = useMemo(
    () => (node ? formatJson(node, { indent, minify: mode === 'minify', sortKeys }) : null),
    [node, indent, mode, sortKeys],
  );

  return (
    <div className="flex flex-col gap-6">
      <Card className="flex flex-col gap-5 p-5 sm:flex-row sm:flex-wrap sm:items-end sm:gap-8">
        <OptionGroup legend="Mode" options={MODE_OPTIONS} value={mode} onValueChange={setMode} />
        {mode === 'pretty' && (
          <OptionGroup
            legend="Indentation"
            options={INDENT_OPTIONS}
            value={indent}
            onValueChange={setIndent}
          />
        )}
        <Toggle
          label="Sort keys"
          description="Alphabetically, at every level."
          checked={sortKeys}
          onCheckedChange={setSortKeys}
          className="sm:w-56"
        />
      </Card>

      {output === null ? (
        <EmptyOutput>Paste valid JSON above to format it.</EmptyOutput>
      ) : (
        <CodeBlock
          title={mode === 'minify' ? 'Minified JSON' : 'Formatted JSON'}
          label="Formatted JSON output"
          code={output}
          actions={
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                downloadText(
                  `${output}\n`,
                  mode === 'minify' ? 'minified.json' : 'formatted.json',
                  'application/json',
                );
              }}
            >
              <Download aria-hidden="true" />
              .json
            </Button>
          }
        />
      )}
    </div>
  );
}
