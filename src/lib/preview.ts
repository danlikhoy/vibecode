import type { VFile } from './vfs';

export const BRIDGE_MARKER = 'vibecode-bridge';

export const BRIDGE_SCRIPT = `(function () {
  function send(level, message, stack) {
    var payload = JSON.stringify({
      type: "console",
      level: level,
      message: String(message == null ? "" : message),
      stack: stack || ""
    });
    try {
      if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
        window.ReactNativeWebView.postMessage(payload);
      }
    } catch (err) {}
    try {
      if (window.parent && window.parent !== window) window.parent.postMessage(payload, "*");
    } catch (err) {}
  }
  ["log", "warn", "error"].forEach(function (level) {
    var original = console[level];
    console[level] = function () {
      var args = Array.prototype.slice.call(arguments);
      try { if (original) original.apply(console, args); } catch (err) {}
      var text = args.map(function (value) {
        if (typeof value === "string") return value;
        try { return JSON.stringify(value); } catch (err) { return String(value); }
      }).join(" ");
      send(level, text, "");
    };
  });
  window.addEventListener("error", function (event) {
    send("error", event.message || "Script error", event.error && event.error.stack || "");
  });
  window.addEventListener("unhandledrejection", function (event) {
    var reason = event.reason;
    var message = reason && (reason.message || String(reason)) || "Unhandled rejection";
    send("error", "Unhandled rejection: " + message, reason && reason.stack || "");
  });
})();`;

const EMPTY_DOCUMENT = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Preview</title>
</head>
<body></body>
</html>
`;

function escapeScript(source: string): string {
  return source.replace(/<\/script/gi, '<\\/script');
}

export function bundlePreview(files: VFile[], options: { desktop?: boolean } = {}): string {
  const htmlFile =
    files.find((file) => /(^|\/)index\.html$/i.test(file.path)) ??
    files.find((file) => file.path.toLowerCase().endsWith('.html'));
  const css = files
    .filter((file) => file.path.toLowerCase().endsWith('.css'))
    .map((file) => file.content)
    .join('\n');
  const js = files
    .filter((file) => file.path.toLowerCase().endsWith('.js'))
    .map((file) => file.content)
    .join('\n;\n');

  let html = htmlFile?.content ?? EMPTY_DOCUMENT;
  html = html.replace(/<link\b[^>]*rel=["']stylesheet["'][^>]*>/gi, '');
  html = html.replace(/<script\b[^>]*\bsrc=["'][^"']+["'][^>]*>\s*<\/script>/gi, '');

  const viewport = options.desktop ? 'width=1280' : 'width=device-width, initial-scale=1';
  const viewportTag = `<meta name="viewport" content="${viewport}" />`;
  if (/<meta\b[^>]*name=["']viewport["'][^>]*>/i.test(html)) {
    html = html.replace(/<meta\b[^>]*name=["']viewport["'][^>]*>/i, viewportTag);
  } else if (html.includes('</head>')) {
    html = html.replace('</head>', `${viewportTag}\n</head>`);
  }

  const styleTag = `<style id="vibecode-css">\n${css}\n</style>`;
  const scriptTag = `<script id="${BRIDGE_MARKER}">\n${BRIDGE_SCRIPT}\n</script>\n<script id="vibecode-js">\n${escapeScript(js)}\n</script>`;

  if (html.includes('</head>')) html = html.replace('</head>', `${styleTag}\n</head>`);
  else html = `${styleTag}\n${html}`;
  if (html.includes('</body>')) html = html.replace('</body>', `${scriptTag}\n</body>`);
  else html = `${html}\n${scriptTag}`;
  return html;
}

export type ConsolePayload = {
  type: 'console';
  level: 'log' | 'warn' | 'error';
  message: string;
  stack: string;
};

export function parseConsolePayload(raw: string): ConsolePayload | null {
  try {
    const data = JSON.parse(raw) as Partial<ConsolePayload>;
    if (data.type !== 'console') return null;
    if (data.level !== 'log' && data.level !== 'warn' && data.level !== 'error') return null;
    return {
      type: 'console',
      level: data.level,
      message: String(data.message ?? ''),
      stack: String(data.stack ?? ''),
    };
  } catch {
    return null;
  }
}
