import { useState } from 'react';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { OptionGroup } from '@/components/ui/OptionGroup';
import { TextField } from '@/components/ui/TextField';

import { formatAmount, formatValue, plainValue } from '../logic/format';
import {
  breakdown,
  compoundToYway,
  goldPrices,
  GRAMS_PER_KILOGRAM,
  GRAMS_PER_TROY_OUNCE,
  gramsToYway,
  KYATTHA_STANDARDS,
  type KyatthaStandard,
  YWAY_PER_KYAT,
  ywayText,
  ywayToGrams,
} from '../logic/gold';
import { div, fromInt, mul, ONE, type Rational, toFixedString } from '../logic/rational';
import { ResultRow } from './Fields';
import { parseField } from './parse';

type Metric = 'g' | 'ozt' | 'kg';
type Source =
  { kind: 'myanmar'; kyat: string; pe: string; yway: string } | { kind: Metric; text: string };

const METRIC: Readonly<Record<Metric, { label: string; grams: Rational }>> = {
  g: { label: 'Grams (g)', grams: ONE },
  ozt: { label: 'Troy ounces (oz t)', grams: GRAMS_PER_TROY_OUNCE },
  kg: { label: 'Kilograms (kg)', grams: GRAMS_PER_KILOGRAM },
};

const STANDARD_OPTIONS = (Object.keys(KYATTHA_STANDARDS) as KyatthaStandard[]).map((id) => ({
  value: id,
  label: KYATTHA_STANDARDS[id].label,
  description: KYATTHA_STANDARDS[id].detail,
}));

const mmk = (value: Rational) => `${formatAmount(value)} MMK`;

/**
 * Myanmar gold weights. Whichever side the user edits is the source; the other side shows
 * the exact conversion, so typing in either direction updates the other live.
 */
export function GoldPanel() {
  const [standard, setStandard] = useState<KyatthaStandard>('market');
  const [source, setSource] = useState<Source>({ kind: 'myanmar', kyat: '1', pe: '8', yway: '0' });
  const [priceText, setPriceText] = useState('');

  const myanmarParsed =
    source.kind === 'myanmar'
      ? { kyat: parseField(source.kyat), pe: parseField(source.pe), yway: parseField(source.yway) }
      : null;
  const metricParsed = source.kind === 'myanmar' ? null : parseField(source.text);

  let totalYway: Rational | null = null;
  if (myanmarParsed) {
    const { kyat, pe, yway } = myanmarParsed;
    const blank = kyat.value === null && pe.value === null && yway.value === null;
    if (!kyat.error && !pe.error && !yway.error && !blank) {
      totalYway = compoundToYway({
        kyat: kyat.value ?? fromInt(0),
        pe: pe.value ?? fromInt(0),
        yway: yway.value ?? fromInt(0),
      });
    }
  } else if (metricParsed?.value && source.kind !== 'myanmar') {
    totalYway = gramsToYway(mul(metricParsed.value, METRIC[source.kind].grams), standard);
  }

  const grams = totalYway ? ywayToGrams(totalYway, standard) : null;
  const parts = totalYway ? breakdown(totalYway) : null;
  const myanmarText = (field: 'kyat' | 'pe' | 'yway') => {
    if (source.kind === 'myanmar') return source[field];
    if (!parts) return '';
    if (field === 'kyat') return parts.kyat.toString();
    if (field === 'pe') return parts.pe.toString();
    return ywayText(parts.ywayHundredths);
  };
  const metricText = (kind: Metric) => {
    if (source.kind === kind) return source.text;
    return grams ? plainValue(div(grams, METRIC[kind].grams)) : '';
  };
  const editMyanmar = (field: 'kyat' | 'pe' | 'yway', value: string) => {
    setSource({
      kind: 'myanmar',
      kyat: myanmarText('kyat'),
      pe: myanmarText('pe'),
      yway: myanmarText('yway'),
      [field]: value,
    });
  };

  const price = parseField(priceText);
  const prices = price.value && totalYway ? goldPrices(price.value, totalYway, standard) : null;
  const perUnit = price.value ? goldPrices(price.value, fromInt(YWAY_PER_KYAT), standard) : null;
  const kyattha = totalYway ? div(totalYway, fromInt(YWAY_PER_KYAT)) : null;

  return (
    <div className="flex flex-col gap-6">
      <OptionGroup<KyatthaStandard>
        legend="Kyattha standard"
        layout="cards"
        options={STANDARD_OPTIONS}
        value={standard}
        onValueChange={setStandard}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>
              Myanmar weight <span lang="my">(ရွှေချိန်)</span>
            </CardTitle>
            <CardDescription>
              <span lang="my">1 ကျပ်သား = 16 ပဲ = 128 ရွေး · 1 ပဲ = 8 ရွေး</span>
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-3 gap-3">
            {(
              [
                ['kyat', 'ကျပ်', 'Kyat'],
                ['pe', 'ပဲ', 'Pe'],
                ['yway', 'ရွေး', 'Yway'],
              ] as const
            ).map(([field, myanmar, english]) => (
              <TextField
                key={field}
                label={
                  <>
                    <span lang="my">{myanmar}</span> {english}
                  </>
                }
                inputMode="decimal"
                value={myanmarText(field)}
                error={myanmarParsed?.[field].error}
                onChange={(event) => {
                  editMyanmar(field, event.currentTarget.value);
                }}
              />
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Metric &amp; troy</CardTitle>
            <CardDescription>Edit any field — the others follow.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-3">
            {(Object.keys(METRIC) as Metric[]).map((kind) => (
              <TextField
                key={kind}
                label={METRIC[kind].label}
                inputMode="decimal"
                value={metricText(kind)}
                error={source.kind === kind ? metricParsed?.error : null}
                onChange={(event) => {
                  setSource({ kind, text: event.currentTarget.value });
                }}
              />
            ))}
          </CardContent>
        </Card>
      </div>

      <p
        role="status"
        aria-label="Weight summary"
        className="font-mono text-sm text-fg tabular-nums"
      >
        {grams && parts && kyattha ? (
          <>
            <span lang="my">
              {parts.kyat.toString()} ကျပ် {parts.pe.toString()} ပဲ {ywayText(parts.ywayHundredths)}{' '}
              ရွေး
            </span>{' '}
            = {formatValue(grams)} g = {formatValue(kyattha)} kyattha
          </>
        ) : (
          'Enter a weight on either side.'
        )}
      </p>

      <Card>
        <CardHeader>
          <CardTitle>
            Gold value <span lang="my">(ရွှေဈေး)</span>
          </CardTitle>
          <CardDescription>Enter today’s price for one kyattha (ကျပ်သား) in MMK.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <TextField
            label="Price per kyattha (MMK)"
            inputMode="decimal"
            placeholder="e.g. 4,500,000"
            value={priceText}
            error={price.error}
            className="sm:max-w-xs"
            onChange={(event) => {
              setPriceText(event.currentTarget.value);
            }}
          />
          <dl className="flex flex-col">
            <ResultRow
              label="Total value"
              value={prices ? mmk(prices.total) : '—'}
              copyValue={prices ? toFixedString(prices.total, 2) : ''}
              copyLabel="Copy total value"
              highlighted
            />
            <ResultRow
              label="Per pe"
              myanmar="တစ်ပဲ"
              value={perUnit ? mmk(perUnit.perPe) : '—'}
              copyValue={perUnit ? toFixedString(perUnit.perPe, 2) : ''}
              copyLabel="Copy price per pe"
            />
            <ResultRow
              label="Per yway"
              myanmar="တစ်ရွေး"
              value={perUnit ? mmk(perUnit.perYway) : '—'}
              copyValue={perUnit ? toFixedString(perUnit.perYway, 2) : ''}
              copyLabel="Copy price per yway"
            />
            <ResultRow
              label="Per gram"
              value={perUnit ? mmk(perUnit.perGram) : '—'}
              copyValue={perUnit ? toFixedString(perUnit.perGram, 2) : ''}
              copyLabel="Copy price per gram"
            />
          </dl>
        </CardContent>
      </Card>
    </div>
  );
}
