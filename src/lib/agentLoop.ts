import { extractApiError, parseAnthropicResponse, parseOpenAIResponse, buildAnthropicRequest, buildOpenAIRequest, systemPrompt, withLooseToolCalls, type ModelMessage, type ProviderKind } from './providers';
import { executeTool, type ToolCard } from './tools';
import type { Project } from './vfs';

type FetchLike = (url: string, init: { method: string; headers: Record<string, string>; body: string }) => Promise<{
  ok: boolean;
  status: number;
  text: () => Promise<string>;
}>;

export type AgentLoopResult = {
  project: Project;
  text: string;
  tools: ToolCard[];
  isPlan: boolean;
};

export async function runAgentLoop(options: {
  fetchImpl?: FetchLike;
  kind: ProviderKind;
  model: string;
  apiKey: string;
  baseUrl?: string;
  folderId?: string;
  history: ModelMessage[];
  project: Project;
  mode: 'agent' | 'plan';
  maxTurns?: number;
}): Promise<AgentLoopResult> {
  const fetchImpl = options.fetchImpl ?? (fetch as unknown as FetchLike);
  const maxTurns = options.maxTurns ?? 6;
  const readOnly = options.mode === 'plan';
  let project = options.project;
  let messages = [...options.history];
  const tools: ToolCard[] = [];
  let text = '';
  const system = systemPrompt(options.mode);

  for (let turn = 0; turn < maxTurns; turn += 1) {
    const request =
      options.kind === 'anthropic'
        ? buildAnthropicRequest({
            model: options.model,
            apiKey: options.apiKey,
            system,
            messages,
          })
        : buildOpenAIRequest({
            model: options.model,
            apiKey: options.apiKey,
            baseUrl: options.baseUrl || 'https://api.openai.com/v1',
            system,
            messages,
            kind: options.kind,
            folderId: options.folderId,
          });
    const response = await fetchImpl(request.url, request.init);
    const raw = await response.text();
    if (!response.ok) throw new Error(extractApiError(raw, response.status));
    let parsed;
    try {
      const data = JSON.parse(raw) as unknown;
      parsed = withLooseToolCalls(options.kind === 'anthropic' ? parseAnthropicResponse(data) : parseOpenAIResponse(data));
    } catch {
      return { project, text: raw.trim().slice(0, 6000) || 'Done.', tools, isPlan: readOnly };
    }
    if (parsed.text) text = parsed.text;
    if (parsed.toolCalls.length === 0) {
      return { project, text: text || 'Done.', tools, isPlan: readOnly };
    }
    messages = [...messages, { role: 'assistant', content: parsed.text, toolCalls: parsed.toolCalls }];
    for (const call of parsed.toolCalls) {
      const executed = executeTool(project, call.name, call.input, { readOnly });
      project = executed.project;
      tools.push(executed.card);
      messages = [
        ...messages,
        { role: 'tool', toolCallId: call.id, name: call.name, content: executed.output },
      ];
    }
  }

  return {
    project,
    text: text || 'Stopped after the maximum number of tool turns.',
    tools,
    isPlan: readOnly,
  };
}
