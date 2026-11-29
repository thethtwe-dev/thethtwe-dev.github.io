import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import JsonStudio from './JsonStudio';

let downloads: string[] = [];

beforeEach(() => {
  downloads = [];
  URL.createObjectURL = vi.fn(() => 'blob:test');
  URL.revokeObjectURL = vi.fn();
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    downloads.push(this.download);
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

function setup() {
  const user = userEvent.setup();
  render(<JsonStudio />);
  const input = () => screen.getByRole('textbox', { name: /json input/i });
  async function paste(text: string) {
    await user.clear(input());
    await user.click(input());
    await user.paste(text);
  }
  const output = (label: RegExp) => screen.getByLabelText(label).textContent;
  return { user, input, paste, output };
}

describe('JsonStudio', () => {
  it('loads the sample, validates it and shows stats', async () => {
    const { user, output } = setup();
    expect(screen.getByText('Empty')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /load sample/i }));
    expect(screen.getByText('Valid JSON')).toBeInTheDocument();
    expect(screen.getByText('object')).toBeInTheDocument();
    expect(screen.getByText('12 keys')).toBeInTheDocument();
    expect(output(/formatted json output/i)).toContain('  "user_name": "ada_lovelace",');
  });

  it('reports invalid JSON with line, column and a caret excerpt', async () => {
    const { paste } = setup();
    await paste('{\n  "a": 1,\n}');
    expect(screen.getByText('Invalid JSON')).toBeInTheDocument();
    expect(screen.getByText('Line 3, column 1')).toBeInTheDocument();
    expect(screen.getByText(/Trailing comma before "}"/)).toBeInTheDocument();
    expect(screen.getByText('Paste valid JSON above to format it.')).toBeInTheDocument();
  });

  it('formats with indentation, minify and recursive key sorting, and downloads .json', async () => {
    const { user, paste, output } = setup();
    await paste('{"b":1,"a":{"d":2,"c":[1,2]}}');
    expect(output(/formatted json output/i)).toBe(
      '{\n  "b": 1,\n  "a": {\n    "d": 2,\n    "c": [\n      1,\n      2\n    ]\n  }\n}',
    );

    await user.click(screen.getByRole('radio', { name: '4 spaces' }));
    expect(output(/formatted json output/i)).toContain('\n    "b": 1,');
    await user.click(screen.getByRole('radio', { name: 'Tab' }));
    expect(output(/formatted json output/i)).toContain('\n\t"b": 1,');

    await user.click(screen.getByRole('switch', { name: /sort keys/i }));
    await user.click(screen.getByRole('radio', { name: 'Minify' }));
    expect(output(/formatted json output/i)).toBe('{"a":{"c":[1,2],"d":2},"b":1}');

    await user.click(screen.getByRole('button', { name: '.json' }));
    expect(downloads).toEqual(['minified.json']);
  });

  it('generates Dart models with a sanitized root name and optional copyWith', async () => {
    const { user, output } = setup();
    await user.click(screen.getByRole('button', { name: /load sample/i }));
    await user.click(screen.getByRole('tab', { name: /model generator/i }));

    expect(output(/generated dart code/i)).toContain('class RootModel {');
    expect(output(/generated dart code/i)).toContain("userName: json['user_name'] as String,");
    expect(output(/generated dart code/i)).toContain('final List<Order> orders;');
    expect(output(/generated dart code/i)).toContain('RootModel copyWith({');

    const rootName = screen.getByRole('textbox', { name: /root type name/i });
    await user.clear(rootName);
    await user.type(rootName, 'user profile');
    expect(screen.getByText('Will be generated as UserProfile.')).toBeInTheDocument();
    expect(output(/generated dart code/i)).toContain('class UserProfile {');

    await user.click(screen.getByRole('switch', { name: /copywith/i }));
    expect(output(/generated dart code/i)).not.toContain('copyWith');

    await user.click(screen.getByRole('button', { name: '.dart' }));
    expect(downloads).toEqual(['user_profile.dart']);
  });

  it('generates TypeScript interfaces or types with readonly properties', async () => {
    const { user, output } = setup();
    await user.click(screen.getByRole('button', { name: /load sample/i }));
    await user.click(screen.getByRole('tab', { name: /model generator/i }));
    await user.click(screen.getByRole('radio', { name: 'TypeScript' }));

    expect(output(/generated typescript code/i)).toContain('export interface RootModel {');
    expect(output(/generated typescript code/i)).toContain('  notes?: string;');
    expect(output(/generated typescript code/i)).toContain('  coupon: string | null;');

    await user.click(screen.getByRole('radio', { name: 'type' }));
    await user.click(screen.getByRole('switch', { name: /readonly/i }));
    expect(output(/generated typescript code/i)).toContain('export type RootModel = {');
    expect(output(/generated typescript code/i)).toContain('  readonly id: number;');

    await user.click(screen.getByRole('button', { name: '.ts' }));
    expect(downloads).toEqual(['root-model.ts']);
  });

  it('explains when Dart classes cannot be generated', async () => {
    const { user, paste } = setup();
    await paste('[1, 2, 3]');
    await user.click(screen.getByRole('tab', { name: /model generator/i }));
    expect(screen.getByText(/need a JSON object, or an array of objects/i)).toBeInTheDocument();
    await user.click(screen.getByRole('radio', { name: 'TypeScript' }));
    expect(screen.getByLabelText(/generated typescript code/i)).toHaveTextContent(
      'export type RootModel = number[];',
    );
  });

  it('never writes input or output to web storage', async () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    const { user } = setup();
    await user.click(screen.getByRole('button', { name: /load sample/i }));
    await user.click(screen.getByRole('tab', { name: /model generator/i }));
    expect(setItem).not.toHaveBeenCalled();
    expect(window.localStorage).toHaveLength(0);
    expect(window.sessionStorage).toHaveLength(0);
  });
});
