import { textStats } from '../logic/base64';

const count = (value: number) => value.toLocaleString('en-US');

/** "12 characters · 34 bytes" (Unicode code points and UTF-8 bytes). */
export function formatStats(text: string): string {
  const { characters, bytes } = textStats(text);
  return `${count(characters)} characters · ${count(bytes)} bytes`;
}

export { count };
