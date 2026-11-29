import { Download } from 'lucide-react';
import { useMemo, useState } from 'react';

import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { CodeBlock } from '@/components/ui/CodeBlock';
import { type Option, OptionGroup } from '@/components/ui/OptionGroup';
import { TextField } from '@/components/ui/TextField';
import { Toggle } from '@/components/ui/Toggle';
import { downloadText } from '@/utils/download';

import { generateDart } from '../logic/model/dart';
import { sanitizeRootName, toKebabCase, toSnakeCase } from '../logic/model/naming';
import { generateTypeScript, type TypeScriptOptions } from '../logic/model/typescript';
import type { JsonNode } from '../logic/parse';
import { EmptyOutput } from './EmptyOutput';

type Target = 'dart' | 'typescript';

const TARGET_OPTIONS: readonly Option<Target>[] = [
  { value: 'dart', label: 'Dart (Flutter)' },
  { value: 'typescript', label: 'TypeScript' },
];

const DECLARATION_OPTIONS: readonly Option<TypeScriptOptions['declaration']>[] = [
  { value: 'interface', label: 'interface' },
  { value: 'type', label: 'type' },
];

export function ModelPanel({ node }: { node: JsonNode | null }) {
  const [target, setTarget] = useState<Target>('dart');
  const [rootNameInput, setRootNameInput] = useState('RootModel');
  const [copyWith, setCopyWith] = useState(true);
  const [declaration, setDeclaration] = useState<TypeScriptOptions['declaration']>('interface');
  const [readonly, setReadonly] = useState(false);

  const rootName = sanitizeRootName(rootNameInput);
  const result = useMemo(() => {
    if (!node) return null;
    return target === 'dart'
      ? generateDart(node, rootName, { copyWith })
      : generateTypeScript(node, rootName, { declaration, readonly });
  }, [node, target, rootName, copyWith, declaration, readonly]);

  const filename =
    target === 'dart' ? `${toSnakeCase(rootName)}.dart` : `${toKebabCase(rootName)}.ts`;

  return (
    <div className="flex flex-col gap-6">
      <Card className="grid gap-5 p-5 md:grid-cols-2">
        <div className="flex flex-col gap-5">
          <OptionGroup
            legend="Target"
            options={TARGET_OPTIONS}
            value={target}
            onValueChange={setTarget}
          />
          <TextField
            label="Root type name"
            value={rootNameInput}
            maxLength={64}
            hint={
              rootName === rootNameInput
                ? 'PascalCase identifier.'
                : `Will be generated as ${rootName}.`
            }
            onChange={(event) => {
              setRootNameInput(event.currentTarget.value);
            }}
          />
        </div>
        <div className="flex flex-col gap-4">
          {target === 'dart' ? (
            <>
              <p className="text-sm text-fg-muted">
                Null-safe <code className="font-mono text-fg">final</code> fields, a{' '}
                <code className="font-mono text-fg">const</code> constructor,{' '}
                <code className="font-mono text-fg">fromJson</code> and{' '}
                <code className="font-mono text-fg">toJson</code>. snake_case and kebab-case keys
                become camelCase fields; original keys are kept for JSON.
              </p>
              <Toggle
                label="copyWith()"
                description="Generate an immutable-update helper."
                checked={copyWith}
                onCheckedChange={setCopyWith}
              />
            </>
          ) : (
            <>
              <OptionGroup
                legend="Declaration"
                mono
                options={DECLARATION_OPTIONS}
                value={declaration}
                onValueChange={setDeclaration}
              />
              <Toggle
                label="readonly properties"
                checked={readonly}
                onCheckedChange={setReadonly}
              />
            </>
          )}
        </div>
      </Card>

      {result === null ? (
        <EmptyOutput>Paste valid JSON above to generate models.</EmptyOutput>
      ) : result.ok ? (
        <CodeBlock
          title={target === 'dart' ? 'Dart models' : 'TypeScript types'}
          label={target === 'dart' ? 'Generated Dart code' : 'Generated TypeScript code'}
          code={result.code}
          actions={
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                downloadText(result.code, filename);
              }}
            >
              <Download aria-hidden="true" />
              {target === 'dart' ? '.dart' : '.ts'}
            </Button>
          }
        />
      ) : (
        <Alert variant="warning" title="Can’t generate Dart classes for this JSON">
          {result.message}
        </Alert>
      )}
    </div>
  );
}
