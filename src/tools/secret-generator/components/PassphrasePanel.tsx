import { type Option, OptionGroup } from '@/components/ui/OptionGroup';
import { Slider } from '@/components/ui/Slider';
import { Toggle } from '@/components/ui/Toggle';

import { useGenerator } from '../hooks/useGenerator';
import { useRegenerateShortcut } from '../hooks/useRegenerateShortcut';
import {
  DEFAULT_PASSPHRASE_OPTIONS,
  generatePassphrases,
  PASSPHRASE_WORDS,
  type PassphraseCasing,
  passphraseEntropyBits,
  type PassphraseSeparator,
} from '../logic/passphrase';
import { WORDLIST } from '../logic/wordlist';
import type { PanelProps } from '../types';
import { EntropyMeter } from './EntropyMeter';
import { GeneratorLayout } from './GeneratorLayout';
import { OutputCard } from './OutputCard';
import { QuantitySlider } from './QuantitySlider';

const SEPARATOR_OPTIONS: readonly Option<PassphraseSeparator>[] = [
  { value: '-', label: '-' },
  { value: '_', label: '_' },
  { value: '.', label: '.' },
  { value: ' ', label: 'space' },
  { value: '', label: 'none' },
];

const CASING_OPTIONS: readonly Option<PassphraseCasing>[] = [
  { value: 'lower', label: 'lowercase' },
  { value: 'title', label: 'Title Case' },
  { value: 'upper', label: 'UPPERCASE' },
];

const BITS_PER_WORD = Math.log2(WORDLIST.length);

export function PassphrasePanel({ active, onRecord }: PanelProps) {
  const generator = useGenerator(DEFAULT_PASSPHRASE_OPTIONS, generatePassphrases);
  const { options } = generator;
  const bits = passphraseEntropyBits(options);

  function regenerate() {
    onRecord('Passphrase', generator.regenerate());
  }
  useRegenerateShortcut(active, regenerate);

  return (
    <GeneratorLayout
      output={
        <OutputCard
          itemLabel="passphrase"
          values={generator.values}
          onRegenerate={regenerate}
          onCopied={(values) => {
            onRecord('Passphrase', values);
          }}
          footer={
            <EntropyMeter
              bits={bits}
              detail={`${options.wordCount} words × ${BITS_PER_WORD.toFixed(2)} bits (${WORDLIST.length.toLocaleString('en-US')}-word list)${options.includeNumber ? ' + digit' : ''}`}
            />
          }
        />
      }
      options={
        <>
          <Slider
            label="Words"
            min={PASSPHRASE_WORDS.min}
            max={PASSPHRASE_WORDS.max}
            value={options.wordCount}
            onValueChange={(wordCount) => {
              generator.setOptions({ wordCount });
            }}
          />
          <OptionGroup
            legend="Separator"
            mono
            options={SEPARATOR_OPTIONS}
            value={options.separator}
            onValueChange={(separator) => {
              generator.setOptions({ separator });
            }}
          />
          <OptionGroup
            legend="Casing"
            options={CASING_OPTIONS}
            value={options.casing}
            onValueChange={(casing) => {
              generator.setOptions({ casing });
            }}
          />
          <Toggle
            label="Include number"
            description="Append a random digit to one random word."
            checked={options.includeNumber}
            onCheckedChange={(includeNumber) => {
              generator.setOptions({ includeNumber });
            }}
          />
          <QuantitySlider value={generator.count} onValueChange={generator.setCount} />
        </>
      }
    />
  );
}
