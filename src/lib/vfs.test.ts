import { describe, expect, it } from 'vitest';
import { blankFiles } from '../data/starters';
import {
  deleteFile,
  listFiles,
  normalizePath,
  readFile,
  replaceOnce,
  searchCode,
  snapshot,
  restoreCheckpoint,
  writeFile,
  type Project,
} from './vfs';

function sample(): Project {
  return {
    id: 'p',
    name: 'Sample',
    updatedAt: 1,
    checkpoints: [],
    files: blankFiles(),
  };
}

describe('virtual filesystem', () => {
  it('rejects path traversal and empty paths', () => {
    expect(() => normalizePath('../secrets')).toThrow(/Invalid path/);
    expect(() => normalizePath('src/../../secrets')).toThrow(/Invalid path/);
    expect(normalizePath('./src/app.js')).toBe('src/app.js');
    expect(normalizePath('/notes/app.js')).toBe('notes/app.js');
  });

  it('writes, reads, searches, and deletes files', () => {
    const created = writeFile(sample(), 'notes.md', 'Ship the preview\n');
    expect(readFile(created, 'notes.md')).toContain('Ship the preview');
    expect(listFiles(created)).toContain('notes.md');
    expect(searchCode(created, 'Ship the')[0]).toMatchObject({ path: 'notes.md', line: 1 });
    const removed = deleteFile(created, 'notes.md');
    expect(listFiles(removed)).not.toContain('notes.md');
    expect(() => readFile(removed, 'notes.md')).toThrow(/not found/i);
  });

  it('replaces a unique snippet once and refuses ambiguous matches', () => {
    expect(replaceOnce('alpha beta alpha', 'beta', 'BETA')).toBe('alpha BETA alpha');
    expect(() => replaceOnce('alpha alpha', 'alpha', 'x')).toThrow(/more than once/);
    expect(() => replaceOnce('alpha', 'missing', 'x')).toThrow(/not found/);
  });

  it('restores a checkpoint snapshot', () => {
    const start = sample();
    const checkpoint = snapshot(start, 'before', 'cp1');
    const edited = writeFile({ ...start, checkpoints: [checkpoint] }, 'index.html', '<h1>Changed</h1>\n');
    const restored = restoreCheckpoint(edited, 'cp1');
    expect(readFile(restored, 'index.html')).toBe(readFile(start, 'index.html'));
  });
});
