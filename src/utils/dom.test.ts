import { describe, expect, it } from 'vitest';

import { isTextEntryTarget } from './dom';

function input(type: string) {
  const element = document.createElement('input');
  element.type = type;
  return element;
}

describe('isTextEntryTarget', () => {
  it('treats text-like fields as text entry', () => {
    for (const type of ['text', 'search', 'email', 'password', 'number', 'url']) {
      expect(isTextEntryTarget(input(type))).toBe(true);
    }
    expect(isTextEntryTarget(document.createElement('textarea'))).toBe(true);
    expect(isTextEntryTarget(document.createElement('select'))).toBe(true);
  });

  it('does not treat sliders, toggles, radios or buttons as text entry', () => {
    for (const type of ['range', 'checkbox', 'radio', 'button']) {
      expect(isTextEntryTarget(input(type))).toBe(false);
    }
    expect(isTextEntryTarget(document.createElement('button'))).toBe(false);
    expect(isTextEntryTarget(document.body)).toBe(false);
    expect(isTextEntryTarget(null)).toBe(false);
  });
});
