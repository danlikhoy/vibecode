import { describe, expect, it } from 'vitest';
import { diffLines, diffStats } from './diff';

describe('diffLines', () => {
  it('returns an empty diff for identical text', () => {
    expect(diffLines('a\nb\n', 'a\nb\n', 'file.txt')).toBe('');
    expect(diffStats('')).toEqual({ additions: 0, deletions: 0 });
  });

  it('marks a changed line as a deletion and an addition', () => {
    const diff = diffLines('a\nb\nc\n', 'a\nB\nc\n', 'file.txt');
    expect(diff).toContain('--- a/file.txt');
    expect(diff).toContain('+++ b/file.txt');
    expect(diff).toContain('@@ -1,3 +1,3 @@');
    expect(diff).toContain('\n-b\n');
    expect(diff).toContain('\n+B\n');
    expect(diff).toContain('\n a\n');
    expect(diffStats(diff)).toEqual({ additions: 1, deletions: 1 });
  });

  it('describes a brand new file as additions only', () => {
    const diff = diffLines('', 'hello\n', 'note.txt');
    expect(diff).toContain('@@ -0,0 +1,1 @@');
    expect(diff).toContain('+hello');
    expect(diffStats(diff)).toEqual({ additions: 1, deletions: 0 });
  });
});
