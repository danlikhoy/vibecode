import { diffLines, diffStats } from './diff';
import { uid } from './id';
import {
  deleteFile,
  findFile,
  listFiles,
  readFile,
  replaceOnce,
  searchCode,
  writeFile,
  type Project,
} from './vfs';

export type ToolName =
  | 'list_files'
  | 'read_file'
  | 'write_file'
  | 'edit_file'
  | 'delete_file'
  | 'search_code';

export type ToolCard = {
  id: string;
  name: string;
  path?: string;
  additions: number;
  deletions: number;
  diff?: string;
  preview?: string;
  ok: boolean;
};

export type ToolExecution = {
  project: Project;
  ok: boolean;
  output: string;
  card: ToolCard;
};

type JsonSchema = {
  type: 'object';
  properties: Record<string, unknown>;
  required?: string[];
  additionalProperties: boolean;
};

export type ToolSpec = {
  name: ToolName;
  description: string;
  input_schema: JsonSchema;
};

const objectSchema = (properties: Record<string, unknown>, required: string[] = []): JsonSchema => ({
  type: 'object',
  properties,
  required,
  additionalProperties: false,
});

export const TOOLS: ToolSpec[] = [
  {
    name: 'list_files',
    description: 'List every file path in the virtual project.',
    input_schema: objectSchema({}),
  },
  {
    name: 'read_file',
    description: 'Read the full text of one project file.',
    input_schema: objectSchema({ path: { type: 'string', description: 'Project-relative path' } }, ['path']),
  },
  {
    name: 'write_file',
    description: 'Create a file or replace its entire contents.',
    input_schema: objectSchema(
      {
        path: { type: 'string' },
        content: { type: 'string' },
      },
      ['path', 'content'],
    ),
  },
  {
    name: 'edit_file',
    description:
      'Replace one exact old_string match with new_string. old_string must appear once and include the surrounding lines needed to be unique.',
    input_schema: objectSchema(
      {
        path: { type: 'string' },
        old_string: { type: 'string' },
        new_string: { type: 'string' },
      },
      ['path', 'old_string', 'new_string'],
    ),
  },
  {
    name: 'delete_file',
    description: 'Delete one file from the project.',
    input_schema: objectSchema({ path: { type: 'string' } }, ['path']),
  },
  {
    name: 'search_code',
    description: 'Search file contents for a case-insensitive substring. Returns path, line, and a short snippet.',
    input_schema: objectSchema({ query: { type: 'string' } }, ['query']),
  },
];

const WRITE_TOOLS = new Set<ToolName>(['write_file', 'edit_file', 'delete_file']);

function asString(value: unknown, field: string): string {
  if (typeof value !== 'string') throw new Error(`${field} must be a string`);
  return value;
}

function clip(text: string, maxLines: number): string {
  const lines = text.split('\n');
  if (lines.length <= maxLines) return text;
  return `${lines.slice(0, maxLines).join('\n')}\n…`;
}

function cardFor(
  name: string,
  path: string | undefined,
  ok: boolean,
  diff = '',
  preview = '',
): ToolCard {
  const stats = diffStats(diff);
  return {
    id: uid('tool_'),
    name,
    path,
    additions: stats.additions,
    deletions: stats.deletions,
    diff: diff ? clip(diff, 80) : undefined,
    preview: preview || undefined,
    ok,
  };
}

export function executeTool(
  project: Project,
  name: string,
  input: Record<string, unknown>,
  options: { readOnly?: boolean } = {},
): ToolExecution {
  const tool = name as ToolName;
  if (options.readOnly && WRITE_TOOLS.has(tool)) {
    const output = `Plan mode is read-only. ${name} was blocked. Describe the change instead of editing files.`;
    return {
      project,
      ok: false,
      output,
      card: cardFor(name, typeof input.path === 'string' ? input.path : undefined, false, '', output),
    };
  }

  try {
    switch (tool) {
      case 'list_files': {
        const paths = listFiles(project);
        const output = paths.length ? paths.join('\n') : '(no files)';
        return { project, ok: true, output, card: cardFor(name, undefined, true, '', output) };
      }
      case 'read_file': {
        const path = asString(input.path, 'path');
        const content = readFile(project, path);
        const output = `File: ${path}\n${content}`;
        const preview = clip(content, 24);
        return { project, ok: true, output, card: cardFor(name, path, true, '', preview) };
      }
      case 'search_code': {
        const query = asString(input.query, 'query');
        const hits = searchCode(project, query);
        const output = hits.length
          ? hits.map((hit) => `${hit.path}:${hit.line}: ${hit.text}`).join('\n')
          : `No matches for ${query}`;
        return { project, ok: true, output, card: cardFor(name, undefined, true, '', clip(output, 24)) };
      }
      case 'write_file': {
        const path = asString(input.path, 'path');
        const content = asString(input.content, 'content');
        const previous = findFile(project, path)?.content ?? '';
        const next = writeFile(project, path, content, true);
        const diff = diffLines(previous, content, path);
        return {
          project: next,
          ok: true,
          output: `Wrote ${path}`,
          card: cardFor(name, path, true, diff, ''),
        };
      }
      case 'edit_file': {
        const path = asString(input.path, 'path');
        const oldString = asString(input.old_string, 'old_string');
        const newString = asString(input.new_string, 'new_string');
        const previous = readFile(project, path);
        const updated = replaceOnce(previous, oldString, newString);
        const next = writeFile(project, path, updated, true);
        const diff = diffLines(previous, updated, path);
        return {
          project: next,
          ok: true,
          output: `Edited ${path}`,
          card: cardFor(name, path, true, diff, ''),
        };
      }
      case 'delete_file': {
        const path = asString(input.path, 'path');
        const previous = readFile(project, path);
        const next = deleteFile(project, path);
        const diff = diffLines(previous, '', path);
        return {
          project: next,
          ok: true,
          output: `Deleted ${path}`,
          card: cardFor(name, path, true, diff, ''),
        };
      }
      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  } catch (error) {
    const output = error instanceof Error ? error.message : 'Tool failed';
    const path = typeof input.path === 'string' ? input.path : undefined;
    return { project, ok: false, output, card: cardFor(name, path, false, '', output) };
  }
}
