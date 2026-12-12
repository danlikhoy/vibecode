import { describe, expect, it } from 'vitest';
import { habitFiles } from '../data/starters';
import { BRIDGE_MARKER, bundlePreview, parseConsolePayload } from './preview';

describe('preview bundler', () => {
  it('inlines css and js and injects the console bridge', () => {
    const html = bundlePreview(habitFiles());
    expect(html).toContain('Neon Habits');
    expect(html).toContain('--accent: #4f7cff;');
    expect(html).toContain('countDone');
    expect(html).toContain(BRIDGE_MARKER);
    expect(html).not.toContain('src="app.js"');
    expect(html).not.toContain('href="styles.css"');
    expect(html).toContain('width=device-width');
  });

  it('escapes a closing script tag inside project javascript', () => {
    const html = bundlePreview([
      { path: 'index.html', content: '<html><head></head><body></body></html>' },
      { path: 'app.js', content: 'const html = "</script><script>alert(1)";\n' },
    ]);
    expect(html).toContain('<\\/script>');
    expect(html.match(/<\/script>/gi)?.length).toBe(2);
  });

  it('switches the viewport for the desktop fit mode', () => {
    const html = bundlePreview(habitFiles(), { desktop: true });
    expect(html).toContain('width=1280');
  });

  it('parses console payloads and ignores noise', () => {
    expect(parseConsolePayload('{"type":"console","level":"error","message":"boom","stack":"x"}')).toEqual({
      type: 'console',
      level: 'error',
      message: 'boom',
      stack: 'x',
    });
    expect(parseConsolePayload('not-json')).toBeNull();
    expect(parseConsolePayload('{"type":"other"}')).toBeNull();
  });
});
