import { TOOLS, type ToolName } from './tools';

export type ProviderKind = 'anthropic' | 'openai' | 'deepseek' | 'openrouter' | 'gemini' | 'groq' | 'yandex' | 'custom';

export type DeepSeekRoute = 'openference' | 'freellmapi' | 'direct';

export type ModelToolCall = {
  id: string;
  name: string;
  input: Record<string, unknown>;
};

export type ModelMessage =
  | { role: 'user'; content: string }
  | { role: 'assistant'; content: string; toolCalls?: ModelToolCall[] }
  | { role: 'tool'; toolCallId: string; name: string; content: string };

export type HttpRequest = {
  url: string;
  init: {
    method: 'POST';
    headers: Record<string, string>;
    body: string;
  };
};

export const ANTHROPIC_MODELS = [
  'claude-sonnet-4-20250514',
  'claude-3-7-sonnet-latest',
  'claude-3-5-haiku-latest',
] as const;

export const OPENAI_MODELS = ['gpt-4o', 'gpt-4.1', 'o4-mini'] as const;

export const DEFAULT_OPENAI_BASE = 'https://api.openai.com/v1';

export const OPENROUTER_MODELS_URL = 'https://openrouter.ai/api/v1/models';

export const OPENROUTER_FREE_MODELS = [
  'openrouter/free',
  'meta/muse-ember-1.1:free',
  'nvidia/nemotron-3.5-super-vl:free',
  'google/gemma-4-31b-it:free',
] as const;

export const YANDEX_MODELS = ['aliceai-llm', 'yandexgpt/rc', 'yandexgpt/latest', 'yandexgpt-lite'] as const;

export const YANDEX_BASE_URL = 'https://llm.api.cloud.yandex.net/v1';

export const PROVIDERS: ProviderKind[] = ['anthropic', 'openai', 'deepseek', 'openrouter', 'gemini', 'groq', 'yandex', 'custom'];

export type ProviderPreset = {
  baseUrl: string;
  model: string;
  models: readonly string[];
};

const DEEPSEEK_PRESETS: Record<DeepSeekRoute, ProviderPreset> = {
  openference: {
    baseUrl: 'https://api.openference.com/v1',
    model: 'deepseek-v4.1-flash-free',
    models: ['deepseek-v4.1-flash-free'],
  },
  freellmapi: {
    baseUrl: 'http://localhost:3001/v1',
    model: 'deepseek-ai/DeepSeek-V4-Pro',
    models: ['deepseek-ai/DeepSeek-V4-Pro', 'auto'],
  },
  direct: {
    baseUrl: 'https://api.deepseek.com/v1',
    model: 'deepseek-chat',
    models: ['deepseek-chat', 'deepseek-reasoner'],
  },
};

const PRESETS: Record<Exclude<ProviderKind, 'deepseek'>, ProviderPreset> = {
  anthropic: { baseUrl: '', model: ANTHROPIC_MODELS[0], models: ANTHROPIC_MODELS },
  openai: { baseUrl: DEFAULT_OPENAI_BASE, model: OPENAI_MODELS[0], models: OPENAI_MODELS },
  openrouter: {
    baseUrl: 'https://openrouter.ai/api/v1',
    model: OPENROUTER_FREE_MODELS[0],
    models: OPENROUTER_FREE_MODELS,
  },
  gemini: {
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai/',
    model: 'gemini-flash-latest',
    models: ['gemini-flash-latest', 'gemini-flash-lite-latest'],
  },
  groq: {
    baseUrl: 'https://api.groq.com/openai/v1',
    model: 'openai/gpt-oss-120b',
    models: ['openai/gpt-oss-120b', 'qwen/qwen3-32b'],
  },
  yandex: {
    baseUrl: YANDEX_BASE_URL,
    model: YANDEX_MODELS[0],
    models: YANDEX_MODELS,
  },
  custom: { baseUrl: DEFAULT_OPENAI_BASE, model: 'gpt-4o', models: [] },
};

export function yandexModelUri(model: string, folderId: string): string {
  const trimmed = model.trim();
  if (trimmed.startsWith('gpt://')) return trimmed;
  const folder = folderId.trim();
  if (!folder) return trimmed;
  return `gpt://${folder}/${trimmed}`;
}

export function yandexAuthorization(apiKey: string): string {
  return apiKey.startsWith('t1.') ? `Bearer ${apiKey}` : `Api-Key ${apiKey}`;
}

export function isProviderKind(value: unknown): value is ProviderKind {
  return typeof value === 'string' && (PROVIDERS as string[]).includes(value);
}

export function isDeepSeekRoute(value: unknown): value is DeepSeekRoute {
  return value === 'openference' || value === 'freellmapi' || value === 'direct';
}

export function presetFor(provider: ProviderKind, route: DeepSeekRoute = 'openference'): ProviderPreset {
  if (provider === 'deepseek') return DEEPSEEK_PRESETS[route];
  return PRESETS[provider];
}

export function compatibleProvider(provider: ProviderKind): boolean {
  return provider !== 'anthropic';
}

export function isReasoningModel(model: string): boolean {
  return /^o\d/i.test(model.trim());
}

export function systemPrompt(mode: 'agent' | 'plan'): string {
  return [
    'You are VibeCode, a coding agent inside a phone-sized virtual project.',
    'The project is a static site previewed in a mobile webview. index.html is the entry. CSS and JS files are bundled inline, so keep paths relative and do not load remote CDNs or npm packages.',
    'Use the tools to list, read, and search files. Prefer edit_file with an exact old_string copied from read_file. Use write_file for new files.',
    'Keep the result runnable on a narrow phone screen.',
    mode === 'plan'
      ? 'Plan mode is read-only. Do not edit files. Reply with a concise numbered implementation plan of 3 to 6 steps.'
      : 'Agent mode: change the files with tools, then summarize what changed in a few sentences.',
  ].join('\n');
}

export function anthropicTools() {
  return TOOLS.map((tool) => ({
    name: tool.name,
    description: tool.description,
    input_schema: tool.input_schema,
  }));
}

export function openaiTools() {
  return TOOLS.map((tool) => ({
    type: 'function' as const,
    function: {
      name: tool.name,
      description: tool.description,
      parameters: tool.input_schema,
    },
  }));
}

function toAnthropicMessages(messages: ModelMessage[]) {
  const out: unknown[] = [];
  let index = 0;
  while (index < messages.length) {
    const message = messages[index];
    if (message.role === 'tool') {
      const blocks: unknown[] = [];
      while (index < messages.length && messages[index].role === 'tool') {
        const tool = messages[index] as Extract<ModelMessage, { role: 'tool' }>;
        blocks.push({ type: 'tool_result', tool_use_id: tool.toolCallId, content: tool.content });
        index += 1;
      }
      out.push({ role: 'user', content: blocks });
      continue;
    }
    if (message.role === 'assistant') {
      const content: unknown[] = [];
      if (message.content) content.push({ type: 'text', text: message.content });
      for (const call of message.toolCalls ?? []) {
        content.push({ type: 'tool_use', id: call.id, name: call.name, input: call.input });
      }
      if (content.length === 0) content.push({ type: 'text', text: '' });
      out.push({ role: 'assistant', content });
    } else {
      out.push({ role: 'user', content: message.content });
    }
    index += 1;
  }
  return out;
}

function toOpenAIMessages(system: string, messages: ModelMessage[]) {
  const out: unknown[] = [{ role: 'system', content: system }];
  for (const message of messages) {
    if (message.role === 'tool') {
      out.push({ role: 'tool', tool_call_id: message.toolCallId, content: message.content });
      continue;
    }
    if (message.role === 'assistant' && message.toolCalls?.length) {
      out.push({
        role: 'assistant',
        content: message.content || null,
        tool_calls: message.toolCalls.map((call) => ({
          id: call.id,
          type: 'function',
          function: { name: call.name, arguments: JSON.stringify(call.input ?? {}) },
        })),
      });
      continue;
    }
    out.push({ role: message.role, content: message.content });
  }
  return out;
}

export function chatCompletionsUrl(baseUrl: string): string {
  const trimmed = baseUrl.trim().replace(/\/+$/, '');
  if (!trimmed) throw new Error('Base URL is empty');
  if (trimmed.endsWith('/chat/completions')) return trimmed;
  return `${trimmed}/chat/completions`;
}

function tokenField(model: string, maxTokens: number): Record<string, number> {
  return isReasoningModel(model) ? { max_completion_tokens: maxTokens } : { max_tokens: maxTokens };
}

export function anthropicHeaders(apiKey: string): Record<string, string> {
  return {
    'content-type': 'application/json',
    'x-api-key': apiKey,
    'anthropic-version': '2023-06-01',
    'anthropic-dangerous-direct-browser-access': 'true',
  };
}

export function openaiHeaders(apiKey: string): Record<string, string> {
  return {
    'content-type': 'application/json',
    Authorization: `Bearer ${apiKey}`,
  };
}

export function providerHeaders(kind: ProviderKind, apiKey: string, folderId = ''): Record<string, string> {
  if (kind === 'anthropic') return anthropicHeaders(apiKey);
  const headers: Record<string, string> =
    kind === 'yandex'
      ? { 'content-type': 'application/json', Authorization: yandexAuthorization(apiKey) }
      : openaiHeaders(apiKey);
  if (kind === 'openrouter') {
    headers['HTTP-Referer'] = 'https://vibecode.app';
    headers['X-Title'] = 'VibeCode';
  }
  if (kind === 'yandex' && folderId.trim()) headers['OpenAI-Project'] = folderId.trim();
  return headers;
}

export function buildAnthropicRequest(options: {
  model: string;
  apiKey: string;
  system: string;
  messages: ModelMessage[];
  maxTokens?: number;
  tools?: boolean;
}): HttpRequest {
  const maxTokens = options.maxTokens ?? 4096;
  const body: Record<string, unknown> = {
    model: options.model,
    max_tokens: maxTokens,
    system: options.system,
    messages: toAnthropicMessages(options.messages),
  };
  if (options.tools !== false) body.tools = anthropicTools();
  return {
    url: 'https://api.anthropic.com/v1/messages',
    init: {
      method: 'POST',
      headers: anthropicHeaders(options.apiKey),
      body: JSON.stringify(body),
    },
  };
}

export function buildOpenAIRequest(options: {
  model: string;
  apiKey: string;
  baseUrl: string;
  system: string;
  messages: ModelMessage[];
  maxTokens?: number;
  tools?: boolean;
  kind?: ProviderKind;
  folderId?: string;
}): HttpRequest {
  const maxTokens = options.maxTokens ?? 4096;
  const model = options.kind === 'yandex' ? yandexModelUri(options.model, options.folderId ?? '') : options.model;
  const body: Record<string, unknown> = {
    model,
    messages: toOpenAIMessages(options.system, options.messages),
    ...tokenField(model, maxTokens),
  };
  if (options.tools !== false) body.tools = openaiTools();
  return {
    url: chatCompletionsUrl(options.baseUrl),
    init: {
      method: 'POST',
      headers: providerHeaders(options.kind ?? 'openai', options.apiKey, options.folderId),
      body: JSON.stringify(body),
    },
  };
}

export type ParsedModelResponse = {
  text: string;
  toolCalls: ModelToolCall[];
};

function safeJson(raw: unknown): Record<string, unknown> {
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) return raw as Record<string, unknown>;
  if (typeof raw !== 'string' || !raw.trim()) return {};
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed as Record<string, unknown>;
    return {};
  } catch {
    return {};
  }
}

export function parseAnthropicResponse(data: unknown): ParsedModelResponse {
  const record = (data ?? {}) as { content?: { type?: string; text?: string; id?: string; name?: string; input?: unknown }[] };
  const blocks = Array.isArray(record.content) ? record.content : [];
  const text = blocks
    .filter((block) => block.type === 'text')
    .map((block) => block.text ?? '')
    .join('\n')
    .trim();
  const toolCalls = blocks
    .filter((block) => block.type === 'tool_use')
    .map((block) => ({
      id: String(block.id ?? ''),
      name: String(block.name ?? ''),
      input: safeJson(block.input),
    }));
  return { text, toolCalls };
}

function textFromContent(content: unknown): string {
  if (typeof content === 'string') return content.trim();
  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (typeof part === 'string') return part;
        if (part && typeof part === 'object' && 'text' in part) return String((part as { text?: unknown }).text ?? '');
        return '';
      })
      .join('\n')
      .trim();
  }
  return '';
}

export function parseOpenAIResponse(data: unknown): ParsedModelResponse {
  try {
    const record = (data ?? {}) as {
      choices?: { message?: { content?: unknown; tool_calls?: unknown } }[];
    };
    const message = record.choices?.[0]?.message;
    const text = textFromContent(message?.content);
    const rawCalls = Array.isArray(message?.tool_calls) ? message.tool_calls : [];
    const toolCalls = rawCalls.flatMap((call) => {
      if (!call || typeof call !== 'object') return [];
      const recordCall = call as { id?: unknown; function?: { name?: unknown; arguments?: unknown } };
      const name = String(recordCall.function?.name ?? '');
      if (!name) return [];
      return [{ id: String(recordCall.id ?? ''), name, input: safeJson(recordCall.function?.arguments) }];
    });
    return { text, toolCalls };
  } catch {
    return { text: '', toolCalls: [] };
  }
}

function toolFromUnknown(data: unknown, index: number): ModelToolCall | null {
  if (!data || typeof data !== 'object') return null;
  const record = data as Record<string, unknown>;
  if (Array.isArray(record.tool_calls) && record.tool_calls[0]) return toolFromUnknown(record.tool_calls[0], index);
  const nested = record.function;
  const nameSource = nested && typeof nested === 'object' ? (nested as { name?: unknown }).name : record.name ?? record.tool;
  const name = String(nameSource ?? '');
  if (!isToolName(name)) return null;
  const argsSource =
    (nested && typeof nested === 'object' ? (nested as { arguments?: unknown }).arguments : undefined) ??
    record.arguments ??
    record.input ??
    record.parameters ??
    {};
  return { id: `loose_${name}_${index}`, name, input: safeJson(argsSource) };
}

export function parseLooseToolCalls(text: string): ModelToolCall[] {
  const calls: ModelToolCall[] = [];
  const fence = /```(?:json|tool|tool_call)?\s*([\s\S]*?)```/gi;
  for (const match of text.matchAll(fence)) {
    try {
      const parsed = toolFromUnknown(JSON.parse(match[1] ?? ''), calls.length);
      if (parsed) calls.push(parsed);
    } catch {
      // A fenced code sample is not a tool call.
    }
  }
  if (calls.length > 0) return calls;
  const bare = text.match(/\{[\s\S]*"name"\s*:\s*"(?:list_files|read_file|write_file|edit_file|delete_file|search_code)"[\s\S]*\}/);
  if (!bare) return [];
  try {
    const parsed = toolFromUnknown(JSON.parse(bare[0]), 0);
    return parsed ? [parsed] : [];
  } catch {
    return [];
  }
}

export function withLooseToolCalls(parsed: ParsedModelResponse): ParsedModelResponse {
  if (parsed.toolCalls.length > 0) return parsed;
  const toolCalls = parseLooseToolCalls(parsed.text);
  if (toolCalls.length === 0) return parsed;
  const text = parsed.text.replace(/```[\s\S]*?```/g, '').trim();
  return { text, toolCalls };
}

export function parseOpenRouterFreeModels(payload: unknown): string[] {
  const data = (payload as { data?: unknown } | null)?.data;
  if (!Array.isArray(data)) return [];
  const ids: string[] = [];
  for (const item of data) {
    if (!item || typeof item !== 'object') continue;
    const record = item as { id?: unknown; pricing?: { prompt?: unknown; completion?: unknown } };
    const id = String(record.id ?? '').trim();
    if (!id) continue;
    const prompt = Number(record.pricing?.prompt ?? NaN);
    const completion = Number(record.pricing?.completion ?? NaN);
    const freeByPrice = prompt === 0 && completion === 0;
    const freeById = id === 'openrouter/free' || id.endsWith(':free');
    if (freeByPrice || freeById) ids.push(id);
  }
  return [...new Set(ids)];
}

export function extractApiError(raw: string, status: number): string {
  try {
    const data = JSON.parse(raw) as { error?: { message?: string }; message?: string };
    return data.error?.message || data.message || `HTTP ${status}`;
  } catch {
    const trimmed = raw.trim();
    return trimmed ? trimmed.slice(0, 280) : `HTTP ${status}`;
  }
}

export function isToolName(value: string): value is ToolName {
  return TOOLS.some((tool) => tool.name === value);
}

export type StoredSettings = {
  provider: ProviderKind;
  model: string;
  customModel: string;
  baseUrl: string;
  deepseekRoute: DeepSeekRoute;
  folderId: string;
  demoMode: boolean;
  theme: 'dark' | 'light';
  language: 'en' | 'ru';
};

export function applyPreset(settings: StoredSettings, provider: ProviderKind, route?: DeepSeekRoute): StoredSettings {
  const deepseekRoute = provider === 'deepseek' ? (route ?? settings.deepseekRoute) : settings.deepseekRoute;
  const preset = presetFor(provider, deepseekRoute);
  return {
    ...settings,
    provider,
    deepseekRoute,
    model: preset.model,
    customModel: preset.model,
    baseUrl: preset.baseUrl || DEFAULT_OPENAI_BASE,
  };
}

export function normalizeSettings(input: Partial<StoredSettings> | null | undefined): StoredSettings | null {
  if (!input || (input.language !== 'en' && input.language !== 'ru')) return null;
  const provider = isProviderKind(input.provider) ? input.provider : 'anthropic';
  const deepseekRoute = isDeepSeekRoute(input.deepseekRoute) ? input.deepseekRoute : 'openference';
  const preset = presetFor(provider, deepseekRoute);
  const model = (provider === 'custom' ? input.customModel || input.model : input.model)?.trim() || preset.model;
  return {
    provider,
    model,
    customModel: input.customModel?.trim() || model,
    baseUrl: input.baseUrl?.trim() || preset.baseUrl || DEFAULT_OPENAI_BASE,
    deepseekRoute,
    folderId: input.folderId?.trim() ?? '',
    demoMode: Boolean(input.demoMode),
    theme: input.theme === 'light' ? 'light' : 'dark',
    language: input.language,
  };
}
