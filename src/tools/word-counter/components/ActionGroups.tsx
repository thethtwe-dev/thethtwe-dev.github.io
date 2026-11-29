import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Toggle } from '@/components/ui/Toggle';

import { CASE_LABELS, type CaseStyle } from '../logic/case';
import { SORT_LABELS, type SortOrder } from '../logic/clean';

export type CleanAction =
  | { kind: 'trim' }
  | { kind: 'collapse' }
  | { kind: 'empty' }
  | { kind: 'dedupe' }
  | { kind: 'sort'; order: SortOrder }
  | { kind: 'reverse' }
  | { kind: 'html' };

const CLEAN_BUTTONS: readonly { label: string; action: CleanAction }[] = [
  { label: 'Trim lines', action: { kind: 'trim' } },
  { label: 'Collapse extra spaces', action: { kind: 'collapse' } },
  { label: 'Remove empty lines', action: { kind: 'empty' } },
  { label: 'Remove duplicate lines', action: { kind: 'dedupe' } },
  { label: `Sort ${SORT_LABELS.az}`, action: { kind: 'sort', order: 'az' } },
  { label: `Sort ${SORT_LABELS.za}`, action: { kind: 'sort', order: 'za' } },
  { label: 'Sort shortest → longest', action: { kind: 'sort', order: 'length' } },
  { label: 'Reverse lines', action: { kind: 'reverse' } },
  { label: 'Strip HTML tags', action: { kind: 'html' } },
];

const CASE_STYLES: readonly CaseStyle[] = [
  'upper',
  'lower',
  'title',
  'sentence',
  'camel',
  'pascal',
  'snake',
  'kebab',
];

interface ActionGroupsProps {
  disabled: boolean;
  caseSensitive: boolean;
  onCaseSensitiveChange: (value: boolean) => void;
  onClean: (action: CleanAction, label: string) => void;
  onCase: (style: CaseStyle) => void;
}

export function ActionGroups({
  disabled,
  caseSensitive,
  onCaseSensitiveChange,
  onClean,
  onCase,
}: ActionGroupsProps) {
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <Card>
        <CardHeader>
          <CardTitle>Clean up</CardTitle>
          <CardDescription>Every action can be undone.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-wrap gap-2">
            {CLEAN_BUTTONS.map(({ label, action }) => (
              <Button
                key={label}
                size="sm"
                variant="outline"
                disabled={disabled}
                onClick={() => {
                  onClean(action, label);
                }}
              >
                {label}
              </Button>
            ))}
          </div>
          <Toggle
            label="Case-sensitive duplicates"
            description="When off, “Apple” and “apple” count as the same line."
            checked={caseSensitive}
            onCheckedChange={onCaseSensitiveChange}
          />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Change case</CardTitle>
          <CardDescription>The last four convert each line to an identifier.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-2">
            {CASE_STYLES.map((style) => (
              <Button
                key={style}
                size="sm"
                variant="outline"
                className="font-mono"
                disabled={disabled}
                onClick={() => {
                  onCase(style);
                }}
              >
                {CASE_LABELS[style]}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
