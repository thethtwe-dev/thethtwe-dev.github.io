import { describe, expect, it } from 'vitest';

import { baseName, ensureExtension, matchesFileType, sanitizeFileName } from './files';

describe('baseName', () => {
  it('drops the last extension but keeps dotfiles', () => {
    expect(baseName('photo.jpg')).toBe('photo');
    expect(baseName('archive.tar.gz')).toBe('archive.tar');
    expect(baseName('.env')).toBe('.env');
    expect(baseName('README')).toBe('README');
  });
});

describe('sanitizeFileName', () => {
  it('replaces path, reserved and control characters and trims dots/spaces', () => {
    expect(sanitizeFileName('a/b\\c:d*?', 'x')).toBe('a-b-c-d--');
    expect(sanitizeFileName('tab\there\u0000.', 'x')).toBe('tab-here-');
    expect(sanitizeFileName('  ..hidden  name.. ', 'x')).toBe('hidden name');
    expect(sanitizeFileName('   ', 'fallback')).toBe('fallback');
    expect(sanitizeFileName('ကော်ဖီ', 'x')).toBe('ကော်ဖီ');
    expect(sanitizeFileName('a'.repeat(150), 'x')).toHaveLength(100);
  });
});

describe('ensureExtension', () => {
  it('appends the extension unless already present', () => {
    expect(ensureExtension('merged', 'pdf', 'out.pdf')).toBe('merged.pdf');
    expect(ensureExtension('merged.pdf', 'pdf', 'out.pdf')).toBe('merged.pdf');
    expect(ensureExtension('Report.PDF', 'pdf', 'out.pdf')).toBe('Report.PDF');
    expect(ensureExtension('../../etc/passwd', 'pdf', 'out.pdf')).toBe('etc-passwd.pdf');
    expect(ensureExtension('  ', 'pdf', 'out.pdf')).toBe('out.pdf');
    expect(ensureExtension('.pdf', 'pdf', 'out.pdf')).toBe('out.pdf');
  });
});

describe('matchesFileType', () => {
  const file = (name: string, type: string) => ({ name, type, size: 1 });

  it('matches by MIME type, falling back to the extension when the type is empty', () => {
    expect(matchesFileType(file('a.pdf', 'application/pdf'), ['application/pdf'], ['.pdf'])).toBe(
      true,
    );
    expect(matchesFileType(file('A.PDF', ''), ['application/pdf'], ['.pdf'])).toBe(true);
    expect(matchesFileType(file('a.pdf', 'text/plain'), ['application/pdf'], ['.pdf'])).toBe(false);
    expect(matchesFileType(file('a.txt', ''), ['application/pdf'], ['.pdf'])).toBe(false);
  });
});
