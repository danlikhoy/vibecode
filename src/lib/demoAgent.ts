import { choosePalette, extractRoot } from '../data/palettes';
import { FIXES, REFACTORS } from './patches';
import { executeTool, type ToolCard } from './tools';
import type { Project } from './vfs';

export type DemoMode = 'agent' | 'plan';
export type Locale = 'en' | 'ru';

type Intent = 'plan' | 'style' | 'add' | 'fix' | 'refactor' | 'execute' | 'enhance';

export type DemoResult = {
  project: Project;
  text: string;
  tools: ToolCard[];
  isPlan: boolean;
};

function say(locale: Locale, en: string, ru: string): string {
  return locale === 'ru' ? ru : en;
}

export function detectIntent(prompt: string, mode: DemoMode): Intent {
  const text = prompt.toLowerCase();
  if (mode === 'plan' || /(^|\s)\/plan\b/.test(text)) return 'plan';
  if (/execute the following plan|выполни этот план/.test(text)) return 'execute';
  if (/(^|\s)\/fix\b|почин|исправ|bug|error|stack/.test(text)) return 'fix';
  if (/(^|\s)\/style\b|theme|palette|color|colour|restyle|палитр|цвет|тем[аыу]|indigo|sunset|emerald|ocean|glow|индиго|закат/.test(text)) {
    return 'style';
  }
  if (/(^|\s)\/add\b|добав|feature|секц|component|habit/.test(text)) return 'add';
  if (/(^|\s)\/refactor\b|рефактор|cleanup|clean up/.test(text)) return 'refactor';
  return 'enhance';
}

export function featureName(prompt: string, fallback: string): string {
  const quoted = prompt.match(/["“']([^"”']{2,40})["”']/);
  if (quoted?.[1]) return quoted[1].trim();
  const stripped = prompt.replace(/^\s*\/(add|style|fix|refactor|plan)\s*/i, '');
  const match = stripped.match(/(?:add|добавь)\s+(?:a|an|the|новую|новый|привычку)?\s*(.+)$/i);
  if (!match?.[1]) return fallback;
  const name = match[1]
    .replace(/[.?!].*$/, '')
    .replace(/^\s*(a|an|the|новую|новый|привычку)\s+/i, '')
    .replace(/\s+\b(habit|feature|section|привычку)\b\s*$/i, '')
    .trim();
  if (name.length < 2 || /^(feature|section|something|фичу|фича|секцию)$/i.test(name)) return fallback;
  return name.slice(0, 40);
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function run(
  project: Project,
  tools: ToolCard[],
  name: string,
  input: Record<string, unknown>,
  readOnly = false,
): Project {
  const result = executeTool(project, name, input, { readOnly });
  tools.push(result.card);
  return result.project;
}

function readTargets(project: Project, intent: Intent, attachments: string[]): string[] {
  if (attachments.length > 0) return attachments.slice(0, 3);
  const paths = project.files.map((file) => file.path);
  const css = paths.filter((path) => path.endsWith('.css'));
  const js = paths.filter((path) => path.endsWith('.js'));
  const html = paths.filter((path) => path.endsWith('.html'));
  if (intent === 'style') return [...css, ...html].slice(0, 3);
  if (intent === 'fix' || intent === 'refactor') return [...js, ...html].slice(0, 3);
  return [...html, ...js, ...css].slice(0, 3);
}

function applyStyle(project: Project, prompt: string, tools: ToolCard[]): { project: Project; ok: boolean } {
  const cssFile = project.files.find((file) => file.path.endsWith('.css'));
  if (!cssFile) return { project, ok: false };
  const current = extractRoot(cssFile.content);
  if (!current) return { project, ok: false };
  const next = choosePalette(prompt, current);
  const result = executeTool(project, 'edit_file', {
    path: cssFile.path,
    old_string: current,
    new_string: next,
  });
  tools.push(result.card);
  return { project: result.project, ok: result.ok };
}

function addPatch(project: Project, prompt: string): { path: string; old_string: string; new_string: string } | null {
  const js = project.files.find((file) => file.path.endsWith('.js') && file.content.includes('const HABITS = ['));
  if (js) {
    const match = js.content.match(/const HABITS = \[[\s\S]*?\];/);
    if (!match) return null;
    const name = featureName(prompt, 'Drink water');
    const entry = `  { id: "hx-${name.length}", name: ${JSON.stringify(name)}, done: false },`;
    return {
      path: js.path,
      old_string: match[0],
      new_string: match[0].replace(/\n\];$/, `\n${entry}\n];`),
    };
  }
  const html = project.files.find((file) => file.path.endsWith('.html'));
  if (!html) return null;
  if (html.content.includes('<!-- projects:end -->')) {
    const name = escapeHtml(featureName(prompt, 'Field Notes'));
    return {
      path: html.path,
      old_string: '<!-- projects:end -->',
      new_string: `<article class="card">\n        <p class="meta">New</p>\n        <h3>${name}</h3>\n        <p>Added by the agent.</p>\n      </article>\n      <!-- projects:end -->`,
    };
  }
  if (html.content.includes('<!-- canvas:end -->')) {
    const name = escapeHtml(featureName(prompt, 'Spark'));
    return {
      path: html.path,
      old_string: '<!-- canvas:end -->',
      new_string: `<section class="spark">\n      <h2>${name}</h2>\n      <p>A new block from the agent.</p>\n    </section>\n    <!-- canvas:end -->`,
    };
  }
  return null;
}

function applyPair(
  project: Project,
  tools: ToolCard[],
  pairs: { old: string; next: string }[],
): { project: Project; ok: boolean } {
  for (const pair of pairs) {
    const file = project.files.find((item) => item.content.includes(pair.old));
    if (!file) continue;
    const result = executeTool(project, 'edit_file', {
      path: file.path,
      old_string: pair.old,
      new_string: pair.next,
    });
    tools.push(result.card);
    return { project: result.project, ok: result.ok };
  }
  return { project, ok: false };
}

function planText(project: Project, locale: Locale): string {
  const files = project.files.map((file) => file.path).join(', ') || 'index.html';
  if (locale === 'ru') {
    return [
      `1. Прочитать ${files} и оставить входной точкой index.html.`,
      '2. Подкрутить токены в styles.css, чтобы контраст оставался читаемым на телефоне.',
      '3. Добавить один интерактивный элемент и проверить, что он пишет в консоль превью.',
    ].join('\n');
  }
  return [
    `1. Read ${files} and keep index.html as the preview entry.`,
    '2. Tune the tokens in styles.css so contrast stays crisp on a phone.',
    '3. Add one interactive element and confirm it logs to the preview console.',
  ].join('\n');
}

export function runDemoTurn(options: {
  project: Project;
  prompt: string;
  mode: DemoMode;
  attachments: string[];
  locale: Locale;
}): DemoResult {
  const intent = detectIntent(options.prompt, options.mode);
  const tools: ToolCard[] = [];
  let project = run(options.project, tools, 'list_files', {});
  if (intent === 'fix') project = run(project, tools, 'search_code', { query: 'BUG' });
  for (const path of readTargets(project, intent, options.attachments)) {
    project = run(project, tools, 'read_file', { path });
  }

  if (intent === 'plan') {
    return {
      project: options.project,
      text: planText(options.project, options.locale),
      tools,
      isPlan: true,
    };
  }

  if (intent === 'style' || intent === 'execute') {
    const styled = applyStyle(project, options.prompt, tools);
    project = styled.project;
    if (intent === 'style') {
      return {
        project,
        tools,
        isPlan: false,
        text: styled.ok
          ? say(
              options.locale,
              'Updated the theme tokens. The preview is already on the new palette.',
              'Обновил токены темы. Превью уже на новой палитре.',
            )
          : say(options.locale, 'I read the styles but could not patch the :root block.', 'Прочитал стили, но не смог заменить блок :root.'),
      };
    }
  }

  if (intent === 'fix') {
    const fixed = applyPair(project, tools, FIXES);
    return {
      project: fixed.project,
      tools,
      isPlan: false,
      text: fixed.ok
        ? say(options.locale, 'Patched the bug the preview was tripping over.', 'Починил ошибку, на которой спотыкалось превью.')
        : say(options.locale, 'I read the project and did not find an automatic patch.', 'Прочитал проект и не нашёл автоматической правки.'),
    };
  }

  if (intent === 'refactor') {
    const refactored = applyPair(project, tools, REFACTORS);
    return {
      project: refactored.project,
      tools,
      isPlan: false,
      text: refactored.ok
        ? say(options.locale, 'Refactored a small helper without changing what it returns.', 'Отрефакторил небольшой хелпер, поведение то же.')
        : say(options.locale, 'Nothing obvious to refactor in the current files.', 'В текущих файлах нечего очевидного рефакторить.'),
    };
  }

  const patch = addPatch(project, options.prompt);
  if (!patch) {
    return {
      project,
      tools,
      isPlan: false,
      text: say(options.locale, 'I inspected the project, but there was no safe place to insert a feature.', 'Осмотрел проект, но не нашёл безопасного места для новой фичи.'),
    };
  }
  const edited = executeTool(project, 'edit_file', patch);
  tools.push(edited.card);
  const executed = intent === 'execute';
  return {
    project: edited.project,
    tools,
    isPlan: false,
    text: edited.ok
      ? say(
          options.locale,
          executed ? 'Executed the plan: refreshed the palette and added a feature.' : 'Added a feature in the project files. Open Preview to try it.',
          executed ? 'Выполнил план: обновил палитру и добавил фичу.' : 'Добавил фичу в файлы проекта. Открой Превью, чтобы попробовать.',
        )
      : edited.output,
  };
}
