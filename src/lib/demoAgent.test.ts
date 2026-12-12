import { describe, expect, it } from 'vitest';
import { createInitialWorkspace } from '../data/workspace';
import { featureName, runDemoTurn } from './demoAgent';
import { paletteBlock } from '../data/palettes';

describe('demo agent', () => {
  const workspace = createInitialWorkspace('en');
  const neon = workspace.projects[0];

  it('seeds a real indigo edit with a unified diff', () => {
    const assistant = workspace.chats.neon[1];
    const edit = assistant.tools?.find((tool) => tool.name === 'edit_file');
    expect(edit?.ok).toBe(true);
    expect(edit?.additions).toBeGreaterThan(0);
    expect(edit?.deletions).toBeGreaterThan(0);
    expect(edit?.diff).toContain('+  --accent: #4f7cff;');
    expect(edit?.diff).toContain('-  --accent: #ff6b8a;');
    expect(neon.files.find((file) => file.path === 'styles.css')?.content.startsWith(paletteBlock('indigo'))).toBe(true);
    expect(neon.checkpoints[0]?.files.find((file) => file.path === 'styles.css')?.content).toContain('#ff6b8a');
    expect(workspace.projects.map((item) => item.name)).toEqual([
      'Neon Habit Tracker',
      'Portfolio Mini-Site',
      'Blank Canvas',
    ]);
  });

  it('restyles, adds, fixes, and refactors through real tool calls', () => {
    const styled = runDemoTurn({ project: neon, prompt: '/style sunset glow', mode: 'agent', attachments: [], locale: 'en' });
    expect(styled.project.files.find((file) => file.path === 'styles.css')?.content).toContain('#ff6b8a');
    expect(styled.tools.some((tool) => tool.name === 'edit_file' && tool.ok)).toBe(true);
    expect(styled.project.files.find((file) => file.path === 'app.js')?.content).toBe(
      neon.files.find((file) => file.path === 'app.js')?.content,
    );

    expect(featureName('/add Add a meditation habit', 'Drink water')).toBe('meditation');
    const added = runDemoTurn({
      project: neon,
      prompt: '/add Add a meditation habit',
      mode: 'agent',
      attachments: [],
      locale: 'en',
    });
    expect(added.project.files.find((file) => file.path === 'app.js')?.content).toContain('"meditation"');

    const fixed = runDemoTurn({ project: neon, prompt: '/fix progress can exceed 100', mode: 'agent', attachments: [], locale: 'en' });
    expect(fixed.project.files.find((file) => file.path === 'app.js')?.content).toContain('Math.min(100');
    expect(fixed.project.files.find((file) => file.path === 'app.js')?.content).not.toContain('return pct;');

    const refactored = runDemoTurn({ project: neon, prompt: '/refactor the counter', mode: 'agent', attachments: [], locale: 'ru' });
    expect(refactored.text).toMatch(/хелпер/);
    expect(refactored.project.files.find((file) => file.path === 'app.js')?.content).toContain('list.filter');
  });

  it('stays read-only in plan mode and can execute a plan afterwards', () => {
    const plan = runDemoTurn({ project: neon, prompt: '/plan improve the tracker', mode: 'plan', attachments: [], locale: 'en' });
    expect(plan.isPlan).toBe(true);
    expect(plan.text).toMatch(/^1\./);
    expect(plan.project.files).toEqual(neon.files);
    expect(plan.tools.some((tool) => tool.name === 'write_file' || tool.name === 'edit_file')).toBe(false);

    const executed = runDemoTurn({
      project: neon,
      prompt: 'Execute the following plan:\n1. Refresh the palette\n2. Add a feature',
      mode: 'agent',
      attachments: [],
      locale: 'en',
    });
    expect(executed.project.files.find((file) => file.path === 'styles.css')?.content).not.toContain('#4f7cff');
    expect(executed.project.files.find((file) => file.path === 'app.js')?.content).toContain('Drink water');
  });
});
