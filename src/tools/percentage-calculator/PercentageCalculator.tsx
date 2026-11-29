import { useState } from 'react';

import { OptionGroup } from '@/components/ui/OptionGroup';
import { TextField } from '@/components/ui/TextField';

import type { Rational } from '@/utils/rational';

import { ModeCard } from './components/ModeCard';
import {
  applyPercent,
  type Field,
  type Outcome,
  parseField,
  percentChange,
  percentOf,
  percentRatio,
  reversePercent,
  type Sign,
} from './logic/percent';

const SIGN_OPTIONS = [
  { value: 'add', label: '+ Add (tax / markup)' },
  { value: 'subtract', label: '− Subtract (discount)' },
] as const satisfies readonly { value: Sign; label: string }[];

/** Compute only when both fields parsed; otherwise the fields show their own errors. */
function both(
  [a, b]: readonly [Field, Field],
  compute: (x: Rational, y: Rational) => Outcome,
): Outcome | null {
  return a.value && b.value ? compute(a.value, b.value) : null;
}

function NumberInput({
  label,
  value,
  onChange,
  field,
  suffix,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  field: Field;
  suffix?: string;
}) {
  return (
    <TextField
      label={suffix ? `${label} (${suffix})` : label}
      inputMode="decimal"
      value={value}
      error={field.error}
      onChange={(event) => {
        onChange(event.currentTarget.value);
      }}
    />
  );
}

/**
 * Percentage Calculator — five everyday modes with exact decimal maths (Myanmar digits welcome).
 * Every mode starts with a worked example and shows its formula.
 */
export default function PercentageCalculator() {
  const [ofPercent, setOfPercent] = useState('15');
  const [ofBase, setOfBase] = useState('250,000');
  const [ratioPart, setRatioPart] = useState('45');
  const [ratioWhole, setRatioWhole] = useState('200');
  const [changeFrom, setChangeFrom] = useState('1,200');
  const [changeTo, setChangeTo] = useState('1,500');
  const [adjustAmount, setAdjustAmount] = useState('250,000');
  const [adjustPercent, setAdjustPercent] = useState('10');
  const [adjustSign, setAdjustSign] = useState<Sign>('subtract');
  const [reverseFinal, setReverseFinal] = useState('105,000');
  const [reversePercentText, setReversePercentText] = useState('5');
  const [reverseSign, setReverseSign] = useState<Sign>('add');

  const of = [parseField(ofPercent), parseField(ofBase)] as const;
  const ratio = [parseField(ratioPart), parseField(ratioWhole)] as const;
  const change = [parseField(changeFrom), parseField(changeTo)] as const;
  const adjust = [
    parseField(adjustAmount),
    parseField(adjustPercent, { allowNegative: false }),
  ] as const;
  const reverse = [
    parseField(reverseFinal),
    parseField(reversePercentText, { allowNegative: false }),
  ] as const;

  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm text-fg-muted">
        Exact decimal arithmetic — no rounding surprises. Numbers can include commas or Myanmar
        digits (<span lang="my">၁၂၃</span>).
      </p>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <ModeCard
          title="Percent of a number"
          description="What is X% of Y?"
          resultLabel="Result"
          outcome={both(of, percentOf)}
        >
          <div className="grid grid-cols-2 gap-3">
            <NumberInput
              label="Percentage"
              suffix="%"
              value={ofPercent}
              onChange={setOfPercent}
              field={of[0]}
            />
            <NumberInput label="Of" value={ofBase} onChange={setOfBase} field={of[1]} />
          </div>
        </ModeCard>

        <ModeCard
          title="Percentage ratio"
          description="X is what percent of Y?"
          resultLabel="Percentage"
          outcome={both(ratio, percentRatio)}
        >
          <div className="grid grid-cols-2 gap-3">
            <NumberInput
              label="Value (X)"
              value={ratioPart}
              onChange={setRatioPart}
              field={ratio[0]}
            />
            <NumberInput
              label="Total (Y)"
              value={ratioWhole}
              onChange={setRatioWhole}
              field={ratio[1]}
            />
          </div>
        </ModeCard>

        <ModeCard
          title="Percentage change"
          description="From A to B — how much did it go up or down?"
          resultLabel="Change"
          outcome={both(change, percentChange)}
        >
          <div className="grid grid-cols-2 gap-3">
            <NumberInput
              label="From (A)"
              value={changeFrom}
              onChange={setChangeFrom}
              field={change[0]}
            />
            <NumberInput label="To (B)" value={changeTo} onChange={setChangeTo} field={change[1]} />
          </div>
        </ModeCard>

        <ModeCard
          title="Add or subtract a percentage"
          description="Tax, markup or discount on an amount."
          resultLabel="Final amount"
          outcome={both(adjust, (amount, percent) => applyPercent(amount, percent, adjustSign))}
        >
          <OptionGroup<Sign>
            legend="Operation"
            options={SIGN_OPTIONS}
            value={adjustSign}
            onValueChange={setAdjustSign}
          />
          <div className="grid grid-cols-2 gap-3">
            <NumberInput
              label="Amount"
              value={adjustAmount}
              onChange={setAdjustAmount}
              field={adjust[0]}
            />
            <NumberInput
              label="Percentage"
              suffix="%"
              value={adjustPercent}
              onChange={setAdjustPercent}
              field={adjust[1]}
            />
          </div>
        </ModeCard>

        <ModeCard
          title="Find the original amount"
          description="Reverse a percentage, e.g. remove tax from a price that includes it."
          resultLabel="Original amount"
          outcome={both(reverse, (final, percent) => reversePercent(final, percent, reverseSign))}
        >
          <OptionGroup<Sign>
            legend="The final amount includes"
            options={SIGN_OPTIONS}
            value={reverseSign}
            onValueChange={setReverseSign}
          />
          <div className="grid grid-cols-2 gap-3">
            <NumberInput
              label="Final amount"
              value={reverseFinal}
              onChange={setReverseFinal}
              field={reverse[0]}
            />
            <NumberInput
              label="Percentage"
              suffix="%"
              value={reversePercentText}
              onChange={setReversePercentText}
              field={reverse[1]}
            />
          </div>
        </ModeCard>
      </div>
    </div>
  );
}
