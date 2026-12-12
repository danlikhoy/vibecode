import { describe, expect, it } from 'vitest';
import { habitFiles } from '../data/starters';
import { executeTool } from './tools';
import type { Project } from './vfs';

function project(): Project {
  return { id: 'p', name: 'Neon', files: habitFiles(), updatedAt: 1, checkpoints: [] };
}

describe('tool executor', () => {
  it('lists and reads without mutating the project', () => {
    const start = project();
    const listed = executeTool(start, 'list_files', {});
    expect(listed.ok).toBe(true);
    expect(listed.output).toContain('app.js');
    expect(listed.project).toBe(start);
    const read = executeTool(start, 'read_file', { path: 'index.html' });
    expect(read.card.preview).toContain('Neon Habits');
    expect(read.card.path).toBe('index.html');
  });

  it('edits a unique snippet and reports green and red stats', () => {
    const start = project();
    const result = executeTool(start, 'edit_file', {
      path: 'index.html',
      old_string: '<h1>Neon Habits</h1>',
      new_string: '<h1>Night Habits</h1>',
    });
    expect(result.ok).toBe(true);
    expect(result.project.files.find((file) => file.path === 'index.html')?.content).toContain('Night Habits');
    expect(result.card.additions).toBeGreaterThan(0);
    expect(result.card.deletions).toBeGreaterThan(0);
    expect(result.card.diff).toContain('+');
    expect(start.files.find((file) => file.path === 'index.html')?.content).toContain('Neon Habits');
  });

  it('keeps the project unchanged when the patch does not match', () => {
    const start = project();
    const result = executeTool(start, 'edit_file', {
      path: 'app.js',
      old_string: 'this string is not in the file',
      new_string: 'nope',
    });
    expect(result.ok).toBe(false);
    expect(result.project).toBe(start);
    expect(result.output).toMatch(/not found/i);
  });

  it('blocks writes in plan mode', () => {
    const start = project();
    const result = executeTool(start, 'write_file', { path: 'extra.js', content: 'console.log(1)\n' }, { readOnly: true });
    expect(result.ok).toBe(false);
    expect(result.project.files).toHaveLength(start.files.length);
  });

  it('writes and deletes files', () => {
    const written = executeTool(project(), 'write_file', { path: 'extra.js', content: 'console.log("hi")\n' });
    expect(written.ok).toBe(true);
    expect(written.card.additions).toBeGreaterThan(0);
    const removed = executeTool(written.project, 'delete_file', { path: 'extra.js' });
    expect(removed.project.files.some((file) => file.path === 'extra.js')).toBe(false);
  });
});
