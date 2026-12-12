import { router } from 'expo-router';
import { getLocales } from 'expo-localization';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { paletteBlock } from '../data/palettes';
import { cloneBlankFiles } from '../data/starters';
import { createInitialWorkspace } from '../data/workspace';
import { copyFor, type Copy } from '../i18n/copy';
import { runAgentLoop } from '../lib/agentLoop';
import type { ChatMessage } from '../lib/chat';
import { runDemoTurn } from '../lib/demoAgent';
import { uid } from '../lib/id';
import { chatToModelMessages, composeUserPrompt } from '../lib/prompt';
import { applyPreset, normalizeSettings, PROVIDERS, type ProviderKind } from '../lib/providers';
import { deleteFile, findFile, normalizePath, snapshot, writeFile, type Project } from '../lib/vfs';
import { darkPalette, lightPalette, type Palette } from '../theme/colors';
import { VibeCodeLogo } from '../components/VibeCodeLogo';
import { finishGuide, type GuideFinish } from '../lib/onboarding';
import { readOnboardingSeen, writeOnboardingSeen } from '../storage/onboarding';
import { loadWorkspace, saveWorkspace, type Settings } from '../storage/persist';
import { readSecret, saveSecret } from '../storage/secrets';

export type KeyMap = Record<ProviderKind, string>;

type WorkspaceState = {
  activeProjectId: string;
  projects: Project[];
  chats: Record<string, ChatMessage[]>;
};

type AppContextValue = {
  ready: boolean;
  settings: Settings;
  colors: Palette;
  t: Copy;
  projects: Project[];
  activeProject: Project;
  messages: ChatMessage[];
  keys: KeyMap;
  busy: boolean;
  usingDemo: boolean;
  pendingNonce: number;
  setActiveProject: (id: string) => void;
  createProject: (name: string) => void;
  renameProject: (id: string, name: string) => void;
  deleteProject: (id: string) => 'last' | null;
  createFile: (path: string) => 'invalid' | 'exists' | null;
  saveFile: (path: string, content: string) => void;
  removeFile: (path: string) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  setKey: (provider: ProviderKind, value: string) => Promise<void>;
  sendMessage: (text: string, mode: 'agent' | 'plan', attachments: string[]) => Promise<void>;
  restoreCheckpoint: (checkpointId: string) => void;
  queueFix: (text: string) => void;
  consumeFix: () => string | null;
  guideOpen: boolean;
  replayGuide: () => void;
  dismissGuide: (action: GuideFinish) => Promise<void>;
};

const AppContext = createContext<AppContextValue | null>(null);

function deviceLanguage(): 'en' | 'ru' {
  try {
    const code = getLocales()[0]?.languageCode?.toLowerCase() ?? '';
    return code.startsWith('ru') ? 'ru' : 'en';
  } catch {
    return 'en';
  }
}

function defaultSettings(language: 'en' | 'ru'): Settings {
  return normalizeSettings({ provider: 'anthropic', language, theme: 'dark', demoMode: false }) as Settings;
}

function templateFor(path: string): string {
  if (path.endsWith('.html')) {
    return '<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="utf-8" />\n<meta name="viewport" content="width=device-width, initial-scale=1" />\n<title>New</title>\n</head>\n<body>\n  <h1>New file</h1>\n</body>\n</html>\n';
  }
  if (path.endsWith('.css')) {
    return `${paletteBlock('indigo')}\n\nbody {\n  margin: 0;\n  background: var(--bg);\n  color: var(--text);\n  font-family: system-ui, sans-serif;\n}\n`;
  }
  if (path.endsWith('.js')) return 'console.log("ready");\n';
  return '';
}

function resolveModel(settings: Settings): string {
  return settings.model.trim() || settings.customModel.trim() || 'gpt-4o';
}

const SECRET_KEYS: Record<ProviderKind, string> = {
  anthropic: 'vibecode.key.anthropic',
  openai: 'vibecode.key.openai',
  deepseek: 'vibecode.key.deepseek',
  openrouter: 'vibecode.key.openrouter',
  gemini: 'vibecode.key.gemini',
  groq: 'vibecode.key.groq',
  yandex: 'vibecode.key.yandex',
  custom: 'vibecode.key.custom',
};

const EMPTY_KEYS: KeyMap = {
  anthropic: '',
  openai: '',
  deepseek: '',
  openrouter: '',
  gemini: '',
  groq: '',
  yandex: '',
  custom: '',
};

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [settings, setSettings] = useState<Settings>(() => defaultSettings('en'));
  const [workspace, setWorkspace] = useState<WorkspaceState>(() => createInitialWorkspace('en'));
  const [keys, setKeys] = useState<KeyMap>(EMPTY_KEYS);
  const [busy, setBusy] = useState(false);
  const [pendingNonce, setPendingNonce] = useState(0);
  const [guideOpen, setGuideOpen] = useState(false);
  const workspaceRef = useRef(workspace);
  const settingsRef = useRef(settings);
  const keysRef = useRef(keys);
  const busyRef = useRef(false);
  const fixRef = useRef<string | null>(null);
  workspaceRef.current = workspace;
  settingsRef.current = settings;
  keysRef.current = keys;

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const [stored, ...secrets] = await Promise.all([
        loadWorkspace(),
        ...PROVIDERS.map((kind) => readSecret(SECRET_KEYS[kind])),
      ]);
      if (cancelled) return;
      if (stored && stored.projects.length > 0) {
        setWorkspace({
          activeProjectId: stored.projects.some((project) => project.id === stored.activeProjectId)
            ? stored.activeProjectId
            : stored.projects[0].id,
          projects: stored.projects,
          chats: stored.chats ?? {},
        });
        setSettings(normalizeSettings(stored.settings) ?? defaultSettings(stored.settings.language));
      } else {
        const language = deviceLanguage();
        setSettings(defaultSettings(language));
        setWorkspace(createInitialWorkspace(language));
      }
      setKeys(
        Object.fromEntries(PROVIDERS.map((kind, index) => [kind, secrets[index] ?? ''])) as KeyMap,
      );
      const seen = await readOnboardingSeen();
      if (cancelled) return;
      setGuideOpen(!seen);
      setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    const handle = setTimeout(() => {
      void saveWorkspace({
        version: 1,
        activeProjectId: workspace.activeProjectId,
        projects: workspace.projects,
        chats: workspace.chats,
        settings,
      });
    }, 220);
    return () => clearTimeout(handle);
  }, [ready, workspace, settings]);

  const activeProject = workspace.projects.find((project) => project.id === workspace.activeProjectId) ?? workspace.projects[0];

  const updateProject = useCallback((projectId: string, recipe: (project: Project) => Project) => {
    setWorkspace((current) => ({
      ...current,
      projects: current.projects.map((project) => (project.id === projectId ? recipe(project) : project)),
    }));
  }, []);

  const setActiveProject = useCallback((id: string) => {
    setWorkspace((current) => (current.projects.some((project) => project.id === id) ? { ...current, activeProjectId: id } : current));
  }, []);

  const createProject = useCallback((name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const id = uid('proj_');
    const next: Project = {
      id,
      name: trimmed.slice(0, 48),
      files: cloneBlankFiles(),
      updatedAt: Date.now(),
      checkpoints: [],
    };
    setWorkspace((current) => ({
      ...current,
      activeProjectId: id,
      projects: [next, ...current.projects],
      chats: { ...current.chats, [id]: [] },
    }));
  }, []);

  const renameProject = useCallback((id: string, name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    updateProject(id, (project) => ({ ...project, name: trimmed.slice(0, 48), updatedAt: Date.now() }));
  }, [updateProject]);

  const deleteProject = useCallback((id: string): 'last' | null => {
    const current = workspaceRef.current;
    if (current.projects.length <= 1) return 'last';
    setWorkspace((state) => {
      const projects = state.projects.filter((project) => project.id !== id);
      const chats = { ...state.chats };
      delete chats[id];
      return {
        projects,
        chats,
        activeProjectId: state.activeProjectId === id ? projects[0].id : state.activeProjectId,
      };
    });
    return null;
  }, []);

  const createFile = useCallback((path: string): 'invalid' | 'exists' | null => {
    const project = workspaceRef.current.projects.find((item) => item.id === workspaceRef.current.activeProjectId);
    if (!project) return 'invalid';
    let normalized = '';
    try {
      normalized = normalizePath(path);
      if (!/^[\w./-]+$/.test(normalized)) return 'invalid';
    } catch {
      return 'invalid';
    }
    if (findFile(project, normalized)) return 'exists';
    updateProject(project.id, (current) => writeFile(current, normalized, templateFor(normalized), false));
    return null;
  }, [updateProject]);

  const saveFile = useCallback((path: string, content: string) => {
    const project = workspaceRef.current.projects.find((item) => item.id === workspaceRef.current.activeProjectId);
    if (!project) return;
    updateProject(project.id, (current) => writeFile(current, path, content, true));
  }, [updateProject]);

  const removeFile = useCallback((path: string) => {
    const project = workspaceRef.current.projects.find((item) => item.id === workspaceRef.current.activeProjectId);
    if (!project || !findFile(project, path)) return;
    updateProject(project.id, (current) => deleteFile(current, path));
  }, [updateProject]);

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setSettings((current) => {
      if (patch.provider && patch.provider !== current.provider) return applyPreset(current, patch.provider);
      if (patch.deepseekRoute && patch.deepseekRoute !== current.deepseekRoute) {
        return applyPreset({ ...current, provider: 'deepseek' }, 'deepseek', patch.deepseekRoute);
      }
      const next = { ...current, ...patch };
      if (patch.model) next.customModel = patch.model;
      if (patch.customModel && patch.model === undefined) next.model = patch.customModel;
      return next;
    });
  }, []);

  const setKey = useCallback(async (provider: ProviderKind, value: string) => {
    const trimmed = value.trim();
    setKeys((current) => ({ ...current, [provider]: trimmed }));
    await saveSecret(SECRET_KEYS[provider], trimmed);
  }, []);

  const restoreCheckpoint = useCallback((checkpointId: string) => {
    const state = workspaceRef.current;
    const project = state.projects.find((item) => item.id === state.activeProjectId);
    const checkpoint = project?.checkpoints.find((item) => item.id === checkpointId);
    if (!project || !checkpoint) return;
    setWorkspace((current) => {
      const chat = current.chats[project.id] ?? [];
      const index = chat.findIndex((message) => message.checkpointId === checkpointId);
      return {
        ...current,
        projects: current.projects.map((item) =>
          item.id === project.id
            ? { ...item, files: checkpoint.files.map((file) => ({ ...file })), updatedAt: Date.now() }
            : item,
        ),
        chats: {
          ...current.chats,
          [project.id]: index >= 0 ? chat.slice(0, index) : chat,
        },
      };
    });
  }, []);

  const queueFix = useCallback((text: string) => {
    fixRef.current = text;
    setPendingNonce((value) => value + 1);
  }, []);

  const consumeFix = useCallback(() => {
    const text = fixRef.current;
    fixRef.current = null;
    return text;
  }, []);

  const replayGuide = useCallback(() => {
    setGuideOpen(true);
  }, []);

  const dismissGuide = useCallback(async (action: GuideFinish) => {
    const result = finishGuide(action);
    await writeOnboardingSeen();
    setGuideOpen(false);
    if (result.destination === 'agent') router.navigate('/');
    if (result.destination === 'settings') router.navigate('/settings');
  }, []);

  const sendMessage = useCallback(async (raw: string, mode: 'agent' | 'plan', attachments: string[]) => {
    const text = raw.trim();
    if (!text || busyRef.current) return;
    const state = workspaceRef.current;
    const project = state.projects.find((item) => item.id === state.activeProjectId);
    if (!project) return;
    const currentSettings = settingsRef.current;
    const currentKeys = keysRef.current;
    const apiKey = currentKeys[currentSettings.provider];
    const useDemo = currentSettings.demoMode || !apiKey;
    busyRef.current = true;
    setBusy(true);
    const checkpoint = snapshot(project, text);
    const userMessage: ChatMessage = {
      id: uid('msg_'),
      role: 'user',
      content: text,
      modelContent: composeUserPrompt(text, project.files, attachments),
      createdAt: Date.now(),
      mode,
      checkpointId: checkpoint.id,
      attachments,
    };
    const pendingId = uid('msg_');
    const pending: ChatMessage = {
      id: pendingId,
      role: 'assistant',
      content: '',
      createdAt: Date.now(),
      mode,
      checkpointId: checkpoint.id,
      pending: true,
    };
    setWorkspace((current) => ({
      ...current,
      projects: current.projects.map((item) =>
        item.id === project.id ? { ...item, checkpoints: [checkpoint, ...item.checkpoints].slice(0, 20) } : item,
      ),
      chats: {
        ...current.chats,
        [project.id]: [...(current.chats[project.id] ?? []), userMessage, pending],
      },
    }));

    try {
      const result = useDemo
        ? runDemoTurn({
            project,
            prompt: text,
            mode,
            attachments,
            locale: currentSettings.language,
          })
        : await runAgentLoop({
            kind: currentSettings.provider,
            model: resolveModel(currentSettings),
            apiKey,
            baseUrl: currentSettings.baseUrl,
            folderId: currentSettings.folderId,
            history: chatToModelMessages(
              (state.chats[project.id] ?? []).map((message) => ({
                role: message.role,
                content: message.content,
                modelContent: message.modelContent,
                pending: message.pending,
                tools: message.tools?.map((tool) => ({ ok: tool.ok, name: tool.name, path: tool.path })),
              })),
              userMessage.modelContent ?? text,
            ),
            project,
            mode,
          });
      const finalMessage: ChatMessage = {
        ...pending,
        pending: false,
        content: result.text,
        tools: result.tools,
        isPlan: result.isPlan,
        error: false,
      };
      setWorkspace((current) => ({
        ...current,
        projects: current.projects.map((item) =>
          item.id === project.id ? { ...item, files: result.project.files.map((file) => ({ ...file })), updatedAt: Date.now() } : item,
        ),
        chats: {
          ...current.chats,
          [project.id]: (current.chats[project.id] ?? []).map((message) => (message.id === pendingId ? finalMessage : message)),
        },
      }));
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Request failed';
      setWorkspace((current) => ({
        ...current,
        chats: {
          ...current.chats,
          [project.id]: (current.chats[project.id] ?? []).map((item) =>
            item.id === pendingId ? { ...item, pending: false, error: true, content: message } : item,
          ),
        },
      }));
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }, []);

  const value = useMemo<AppContextValue | null>(() => {
    if (!activeProject) return null;
    const usingDemo = settings.demoMode || !keys[settings.provider];
    return {
      ready,
      settings,
      colors: settings.theme === 'light' ? lightPalette : darkPalette,
      t: copyFor(settings.language),
      projects: workspace.projects,
      activeProject,
      messages: workspace.chats[activeProject.id] ?? [],
      keys,
      busy,
      usingDemo,
      pendingNonce,
      setActiveProject,
      createProject,
      renameProject,
      deleteProject,
      createFile,
      saveFile,
      removeFile,
      updateSettings,
      setKey,
      sendMessage,
      restoreCheckpoint,
      queueFix,
      consumeFix,
      guideOpen,
      replayGuide,
      dismissGuide,
    };
  }, [
    activeProject,
    ready,
    settings,
    workspace.projects,
    workspace.chats,
    keys,
    busy,
    pendingNonce,
    setActiveProject,
    createProject,
    renameProject,
    deleteProject,
    createFile,
    saveFile,
    removeFile,
    updateSettings,
    setKey,
    sendMessage,
    restoreCheckpoint,
    queueFix,
    consumeFix,
    guideOpen,
    replayGuide,
    dismissGuide,
  ]);

  if (!ready || !value) {
    return (
      <View style={splash.screen}>
        <VibeCodeLogo size={48} />
        <Text style={splash.word}>VibeCode</Text>
      </View>
    );
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const value = useContext(AppContext);
  if (!value) throw new Error('useApp must be used inside AppStateProvider');
  return value;
}

const splash = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#141218', alignItems: 'center', justifyContent: 'center', gap: 12 },
  word: { color: '#E7E0EC', fontSize: 28, fontWeight: '700', letterSpacing: -0.6 },
});
