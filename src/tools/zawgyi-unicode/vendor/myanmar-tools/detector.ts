/*
 * Derived from myanmar-tools 1.2.0, src/zawgyi_detector.ts.
 * Copyright 2017 Google LLC. Licensed under the Apache License, Version 2.0 — see ./LICENSE.
 * Modified: ported to strict TypeScript; the model is decoded once into a flat Float32Array;
 * the magic-number/version header is validated in all builds. Scoring is unchanged.
 */

import { fromBase64 } from '@/utils/encoding';

import { MODEL_BASE64 } from './model';

// Code point ranges that get their own Markov states; everything else is state 0.
const STD_CP0 = 0x1000;
const STD_CP1 = 0x103f;
const AFT_CP0 = 0x104a;
const AFT_CP1 = 0x109f;
const EXA_CP0 = 0xaa60;
const EXA_CP1 = 0xaa7f;
const EXB_CP0 = 0xa9e0;
const EXB_CP1 = 0xa9ff;
const SPC_CP0 = 0x2000;
const SPC_CP1 = 0x200b;

const STD_OFFSET = 1;
const AFT_OFFSET = STD_OFFSET + STD_CP1 - STD_CP0 + 1;
const EXA_OFFSET = AFT_OFFSET + AFT_CP1 - AFT_CP0 + 1;
const EXB_OFFSET = EXA_OFFSET + EXA_CP1 - EXA_CP0 + 1;
const SPC_OFFSET = EXB_OFFSET + EXB_CP1 - EXB_CP0 + 1;

/** "State set version": whether space-like code points have their own states. */
const SSV_STD_EXA_EXB_SPC = 0;

function stateFor(cp: number, ssv: number): number {
  if (cp >= STD_CP0 && cp <= STD_CP1) return cp - STD_CP0 + STD_OFFSET;
  if (cp >= AFT_CP0 && cp <= AFT_CP1) return cp - AFT_CP0 + AFT_OFFSET;
  if (cp >= EXA_CP0 && cp <= EXA_CP1) return cp - EXA_CP0 + EXA_OFFSET;
  if (cp >= EXB_CP0 && cp <= EXB_CP1) return cp - EXB_CP0 + EXB_OFFSET;
  if (ssv === SSV_STD_EXA_EXB_SPC && cp >= SPC_CP0 && cp <= SPC_CP1) {
    return cp - SPC_CP0 + SPC_OFFSET;
  }
  return 0;
}

interface Model {
  ssv: number;
  size: number;
  /** log P(transition | Unicode) − log P(transition | Zawgyi), row-major size × size. */
  differences: Float32Array;
}

const MODEL_TAG = [0x555a4d4f, 0x44454c20]; // "UZMODEL "
const MARKOV_TAG = [0x424d4152, 0x4b4f5620]; // "BMARKOV "

function expectTag(view: DataView, offset: number, tag: readonly number[]): number {
  if (view.getUint32(offset) !== tag[0] || view.getUint32(offset + 4) !== tag[1]) {
    throw new Error('Invalid Zawgyi model data');
  }
  return offset + 8;
}

function decodeModel(): Model {
  const bytes = fromBase64(MODEL_BASE64);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let offset = expectTag(view, 0, MODEL_TAG);
  const version = view.getUint32(offset);
  offset += 4;
  let ssv = 0;
  if (version === 2) {
    ssv = view.getUint32(offset);
    offset += 4;
  } else if (version !== 1) {
    throw new Error('Unsupported Zawgyi model version');
  }

  offset = expectTag(view, offset, MARKOV_TAG);
  if (view.getUint32(offset) !== 0) throw new Error('Unsupported Markov model version');
  offset += 4;
  const size = view.getInt16(offset);
  offset += 2;

  const differences = new Float32Array(size * size);
  for (let from = 0; from < size; from += 1) {
    let entries = view.getInt16(offset);
    offset += 2;
    let fallback = 0;
    if (entries !== 0) {
      fallback = view.getFloat32(offset);
      offset += 4;
    }
    let next = -1;
    for (let to = 0; to < size; to += 1) {
      if (entries > 0 && next < to) {
        next = view.getInt16(offset);
        offset += 2;
        entries -= 1;
      }
      if (next === to) {
        differences[from * size + to] = view.getFloat32(offset);
        offset += 4;
      } else {
        differences[from * size + to] = fallback;
      }
    }
  }
  return { ssv, size, differences };
}

let model: Model | undefined;

/**
 * Probability (0–1) that `input` is Zawgyi rather than Unicode. Values near 1 are strong
 * Zawgyi, near 0 strong Unicode, around 0.5 a toss-up. Returns `-Infinity` when the text has
 * no Myanmar-range code points (no signal).
 */
export function zawgyiProbability(input: string): number {
  model ??= decodeModel();
  const { ssv, size, differences } = model;
  let previous = 0;
  let total = 0;
  let seenTransition = false;
  for (let offset = 0; offset <= input.length; offset += 1) {
    // All relevant characters are in the BMP, so UTF-16 code units suffice.
    const current = offset === input.length ? 0 : stateFor(input.charCodeAt(offset), ssv);
    if (previous !== 0 || current !== 0) {
      total += differences[previous * size + current] ?? 0;
      seenTransition = true;
    }
    previous = current;
  }
  if (!seenTransition) return Number.NEGATIVE_INFINITY;
  return 1 / (1 + Math.exp(total));
}
