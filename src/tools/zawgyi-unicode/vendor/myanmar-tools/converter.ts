/*!
 * @license Apache-2.0
 * Derived from myanmar-tools 1.2.0, src/zawgyi_converter.ts.
 * Copyright 2017 Google LLC. Licensed under the Apache License, Version 2.0 — see ./LICENSE.
 * Modified: ported to strict TypeScript over the generated rule data in ./rules.ts, and a
 * per-phase prefilter that skips positions where no rule of the phase can match (same output,
 * far fewer regex calls). The rule-application algorithm is unchanged.
 */

import { type RuleData, U2Z_PHASES, Z2U_PHASES, ZNORM_PHASES } from './rules';

interface Rule {
  pattern: RegExp;
  replacement: string;
  onlyAtStart: boolean;
  revisit: boolean;
}

interface Phase {
  rules: readonly Rule[];
  /** Matches iff at least one rule in the phase matches at the current position. */
  any: RegExp;
}

function compile(phases: readonly (readonly RuleData[])[]): Phase[] {
  return phases.map((rules) => ({
    rules: rules.map(([pattern, replacement, flags = 0]) => ({
      pattern: new RegExp(`^${pattern}`),
      replacement,
      onlyAtStart: (flags & 1) !== 0,
      revisit: (flags & 2) !== 0,
    })),
    // No rule uses backreferences, so alternation of the patterns is a safe "can anything
    // match here?" test.
    any: new RegExp(`^(?:${rules.map(([pattern]) => pattern).join('|')})`),
  }));
}

/** One phase over the whole string, exactly as upstream `runPhase`. */
function runPhase(phase: Phase, input: string): string {
  let output = '';
  let rest = input;
  let atStart = true;
  while (rest.length > 0) {
    let matched = false;
    if (phase.any.test(rest)) {
      for (const rule of phase.rules) {
        if (rule.onlyAtStart && !atStart) continue;
        const match = rule.pattern.exec(rest);
        if (!match) continue;
        matched = true;
        const tail = rest.length - match[0].length;
        rest = rest.replace(rule.pattern, rule.replacement);
        const consumed = rest.length - tail;
        if (!rule.revisit) {
          output += rest.slice(0, consumed);
          rest = rest.slice(consumed);
        }
      }
    }
    if (!matched) {
      output += rest.charAt(0);
      rest = rest.slice(1);
    }
    atStart = false;
  }
  return output;
}

let z2u: Phase[] | undefined;
let u2z: Phase[] | undefined;
let znorm: Phase[] | undefined;

function runAll(phases: readonly Phase[], input: string): string {
  return phases.reduce((text, phase) => runPhase(phase, text), input);
}

export function zawgyiToUnicode(input: string): string {
  z2u ??= compile(Z2U_PHASES);
  return runAll(z2u, input);
}

export function unicodeToZawgyi(input: string): string {
  u2z ??= compile(U2Z_PHASES);
  return runAll(u2z, input);
}

/** Canonical Zawgyi glyph choice (e.g. wide/narrow medial variants); for comparing Zawgyi text. */
export function normalizeZawgyi(input: string): string {
  znorm ??= compile(ZNORM_PHASES);
  return runAll(znorm, input);
}
