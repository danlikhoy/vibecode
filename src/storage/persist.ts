import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ChatMessage } from '../lib/chat';
import { normalizeSettings, type StoredSettings } from '../lib/providers';
import type { Project } from '../lib/vfs';

export type Settings = StoredSettings;

export type PersistedWorkspace = {
  version: 1;
  activeProjectId: string;
  projects: Project[];
  chats: Record<string, ChatMessage[]>;
  settings: Settings;
};

const KEY = 'vibecode.workspace.v1';

function isProject(value: unknown): value is Project {
  if (!value || typeof value !== 'object') return false;
  const project = value as Project;
  return typeof project.id === 'string' && typeof project.name === 'string' && Array.isArray(project.files) && Array.isArray(project.checkpoints);
}

export async function loadWorkspace(): Promise<PersistedWorkspace | null> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as PersistedWorkspace;
    if (data.version !== 1 || !Array.isArray(data.projects) || !data.projects.every(isProject)) return null;
    const settings = normalizeSettings(data.settings);
    if (!settings) return null;
    return { ...data, settings };
  } catch {
    return null;
  }
}

export async function saveWorkspace(data: PersistedWorkspace): Promise<void> {
  const chats: Record<string, ChatMessage[]> = {};
  for (const [id, messages] of Object.entries(data.chats)) {
    chats[id] = messages.filter((message) => !message.pending).slice(-40);
  }
  const payload: PersistedWorkspace = { ...data, chats, projects: data.projects.map((project) => ({ ...project, checkpoints: project.checkpoints.slice(0, 20) })) };
  await AsyncStorage.setItem(KEY, JSON.stringify(payload));
}
