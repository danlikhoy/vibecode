import { paletteBlock, SEED_BEFORE_ROOT } from './palettes';
import { blankFiles, habitFiles, habitFilesBeforeSeed, portfolioFiles } from './starters';
import type { ChatMessage } from '../lib/chat';
import { executeTool } from '../lib/tools';
import { cloneFiles, snapshot, type Project } from '../lib/vfs';

export type Workspace = {
  activeProjectId: string;
  projects: Project[];
  chats: Record<string, ChatMessage[]>;
};

function project(id: string, name: string, files: Project['files']): Project {
  return { id, name, files: cloneFiles(files), updatedAt: 1, checkpoints: [] };
}

export function createInitialWorkspace(locale: 'en' | 'ru'): Workspace {
  const before = project('neon', 'Neon Habit Tracker', habitFilesBeforeSeed());
  const read = executeTool(before, 'read_file', { path: 'styles.css' });
  const edit = executeTool(before, 'edit_file', {
    path: 'styles.css',
    old_string: SEED_BEFORE_ROOT,
    new_string: paletteBlock('indigo'),
  });
  if (!edit.ok) throw new Error(edit.output);
  const checkpoint = snapshot(before, locale === 'ru' ? 'До смены палитры' : 'Before palette pass', 'cp_seed_style');
  const neon: Project = {
    ...before,
    files: cloneFiles(edit.project.files),
    updatedAt: 2,
    checkpoints: [checkpoint],
  };
  const english = locale !== 'ru';
  const user: ChatMessage = {
    id: 'msg_seed_user',
    role: 'user',
    content: english
      ? '/style Electric indigo, with a deeper night glow.'
      : '/style Электрический индиго и более глубокое свечение.',
    createdAt: 1,
    mode: 'agent',
    checkpointId: checkpoint.id,
    attachments: ['styles.css'],
  };
  const assistant: ChatMessage = {
    id: 'msg_seed_assistant',
    role: 'assistant',
    content: english
      ? 'Updated styles.css. Electric indigo is the accent now.'
      : 'Обновил styles.css. Акцент теперь электрический индиго.',
    createdAt: 2,
    mode: 'agent',
    checkpointId: checkpoint.id,
    tools: [read.card, edit.card],
  };
  return {
    activeProjectId: neon.id,
    projects: [
      neon,
      project('portfolio', 'Portfolio Mini-Site', portfolioFiles()),
      project('blank', 'Blank Canvas', blankFiles()),
    ],
    chats: {
      neon: [user, assistant],
      portfolio: [],
      blank: [],
    },
  };
}

export function freshProjectFiles() {
  return habitFiles();
}
