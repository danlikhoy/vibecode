import { uid } from './id';

export type VFile = {
  path: string;
  content: string;
};

export type Checkpoint = {
  id: string;
  label: string;
  createdAt: number;
  files: VFile[];
};

export type Project = {
  id: string;
  name: string;
  files: VFile[];
  updatedAt: number;
  checkpoints: Checkpoint[];
};

export type SearchHit = {
  path: string;
  line: number;
  text: string;
};

export function normalizePath(input: string): string {
  const cleaned = input.trim().replace(/\\/g, '/').replace(/^\.\/+/, '').replace(/^\/+/, '');
  if (!cleaned || cleaned.includes('\0') || cleaned.split('/').some((part) => part === '..' || part === '')) {
    throw new Error(`Invalid path: ${input}`);
  }
  return cleaned;
}

export function cloneFiles(files: VFile[]): VFile[] {
  return files.map((file) => ({ path: file.path, content: file.content }));
}

export function listFiles(project: Project): string[] {
  return project.files.map((file) => file.path).sort((a, b) => a.localeCompare(b));
}

export function findFile(project: Project, path: string): VFile | undefined {
  const normalized = normalizePath(path);
  return project.files.find((file) => file.path === normalized);
}

export function readFile(project: Project, path: string): string {
  const file = findFile(project, path);
  if (!file) throw new Error(`File not found: ${path}`);
  return file.content;
}

export function writeFile(project: Project, path: string, content: string, overwrite = true): Project {
  const normalized = normalizePath(path);
  if (content.length > 200_000) throw new Error('File is too large for the mobile workspace');
  const exists = project.files.some((file) => file.path === normalized);
  if (exists && !overwrite) throw new Error(`File already exists: ${normalized}`);
  const files = exists
    ? project.files.map((file) => (file.path === normalized ? { path: normalized, content } : file))
    : [...project.files, { path: normalized, content }];
  return { ...project, files, updatedAt: Date.now() };
}

export function deleteFile(project: Project, path: string): Project {
  const normalized = normalizePath(path);
  if (!project.files.some((file) => file.path === normalized)) {
    throw new Error(`File not found: ${path}`);
  }
  return {
    ...project,
    files: project.files.filter((file) => file.path !== normalized),
    updatedAt: Date.now(),
  };
}

export function replaceOnce(content: string, oldString: string, newString: string): string {
  if (!oldString) throw new Error('old_string is empty');
  let count = 0;
  let from = 0;
  let at = -1;
  while (from <= content.length) {
    const index = content.indexOf(oldString, from);
    if (index < 0) break;
    count += 1;
    at = index;
    from = index + oldString.length;
    if (count > 1) break;
  }
  if (count === 0) throw new Error('old_string not found');
  if (count > 1) throw new Error('old_string matched more than once; include more surrounding context');
  return content.slice(0, at) + newString + content.slice(at + oldString.length);
}

export function searchCode(project: Project, query: string): SearchHit[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return [];
  const hits: SearchHit[] = [];
  for (const file of listFiles(project).map((path) => findFile(project, path)!)) {
    const lines = file.content.replace(/\r\n/g, '\n').split('\n');
    for (let index = 0; index < lines.length; index += 1) {
      if (lines[index].toLowerCase().includes(needle)) {
        hits.push({ path: file.path, line: index + 1, text: lines[index].trim().slice(0, 180) });
        if (hits.length >= 50) return hits;
      }
    }
  }
  return hits;
}

export function snapshot(project: Project, label: string, id = uid('cp_')): Checkpoint {
  return {
    id,
    label: label.slice(0, 120),
    createdAt: Date.now(),
    files: cloneFiles(project.files),
  };
}

export function restoreCheckpoint(project: Project, checkpointId: string): Project {
  const checkpoint = project.checkpoints.find((item) => item.id === checkpointId);
  if (!checkpoint) throw new Error('Checkpoint not found');
  return {
    ...project,
    files: cloneFiles(checkpoint.files),
    updatedAt: Date.now(),
  };
}

export function languageOf(path: string): string {
  const ext = path.split('.').pop()?.toLowerCase() ?? '';
  if (ext === 'html' || ext === 'htm') return 'HTML';
  if (ext === 'css') return 'CSS';
  if (ext === 'js' || ext === 'mjs') return 'JS';
  if (ext === 'ts' || ext === 'tsx') return 'TS';
  if (ext === 'json') return 'JSON';
  if (ext === 'md') return 'MD';
  return ext.toUpperCase() || 'TXT';
}
