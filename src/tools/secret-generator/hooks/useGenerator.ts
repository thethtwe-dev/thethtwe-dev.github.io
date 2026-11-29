import { useState } from 'react';

import { BATCH_SIZE } from '../logic/batch';

interface GeneratorState<O> {
  options: O;
  count: number;
  values: string[];
}

/**
 * Options, batch size and generated values for one tab.
 *
 * Values are regenerated in the same state update as the option change (no effects), and
 * randomness only runs in the state initialiser and in event handlers — never during render.
 */
export function useGenerator<O extends object>(
  initialOptions: O,
  generate: (options: O, count: number) => string[],
) {
  const [state, setState] = useState<GeneratorState<O>>(() => ({
    options: initialOptions,
    count: BATCH_SIZE.default,
    values: generate(initialOptions, BATCH_SIZE.default),
  }));

  const update = (options: O, count: number) => {
    setState({ options, count, values: generate(options, count) });
  };

  return {
    options: state.options,
    count: state.count,
    values: state.values,
    setOptions: (patch: Partial<O>) => {
      update({ ...state.options, ...patch }, state.count);
    },
    setCount: (count: number) => {
      update(state.options, count);
    },
    /** Draw fresh values with the current options and return them. */
    regenerate: (): string[] => {
      const values = generate(state.options, state.count);
      setState({ ...state, values });
      return values;
    },
  };
}
