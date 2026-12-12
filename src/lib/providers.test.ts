import { describe, expect, it } from 'vitest';
import { runAgentLoop } from './agentLoop';
import {
  ANTHROPIC_MODELS,
  OPENAI_MODELS,
  applyPreset,
  buildAnthropicRequest,
  buildOpenAIRequest,
  chatCompletionsUrl,
  normalizeSettings,
  parseAnthropicResponse,
  parseOpenAIResponse,
  parseOpenRouterFreeModels,
  presetFor,
  providerHeaders,
  systemPrompt,
  withLooseToolCalls,
  yandexModelUri,
} from './providers';
import { chatToModelMessages, composeUserPrompt } from './prompt';
import type { Project } from './vfs';

const project = (): Project => ({
  id: 'p',
  name: 'P',
  updatedAt: 1,
  checkpoints: [],
  files: [{ path: 'index.html', content: '<h1>Hi</h1>\n' }],
});

describe('provider request builders', () => {
  it('builds an Anthropic messages request with tools and the browser header', () => {
    const request = buildAnthropicRequest({
      model: ANTHROPIC_MODELS[0],
      apiKey: 'sk-ant-test',
      system: 'sys',
      messages: [
        { role: 'user', content: 'fix the title' },
        {
          role: 'assistant',
          content: '',
          toolCalls: [{ id: 'tool_1', name: 'read_file', input: { path: 'index.html' } }],
        },
        { role: 'tool', toolCallId: 'tool_1', name: 'read_file', content: 'File: index.html' },
      ],
    });
    expect(request.url).toBe('https://api.anthropic.com/v1/messages');
    expect(request.init.headers['x-api-key']).toBe('sk-ant-test');
    expect(request.init.headers['anthropic-version']).toBe('2023-06-01');
    expect(request.init.headers['anthropic-dangerous-direct-browser-access']).toBe('true');
    const body = JSON.parse(request.init.body) as {
      model: string;
      tools: { name: string; input_schema: { type: string } }[];
      messages: { role: string; content: unknown }[];
    };
    expect(body.model).toBe('claude-sonnet-4-20250514');
    expect(body.tools.map((tool) => tool.name)).toContain('edit_file');
    expect(body.tools[0].input_schema.type).toBe('object');
    const toolResult = body.messages.at(-1);
    expect(toolResult?.role).toBe('user');
    expect(JSON.stringify(toolResult?.content)).toContain('tool_result');
  });

  it('builds an OpenAI-compatible request, including custom base URLs and reasoning tokens', () => {
    const custom = buildOpenAIRequest({
      model: 'llama-3',
      apiKey: 'sk-local',
      baseUrl: 'http://127.0.0.1:11434/v1/',
      system: 'sys',
      messages: [{ role: 'user', content: 'hi' }],
    });
    expect(custom.url).toBe('http://127.0.0.1:11434/v1/chat/completions');
    expect(custom.init.headers.Authorization).toBe('Bearer sk-local');
    const reasoning = buildOpenAIRequest({
      model: OPENAI_MODELS[2],
      apiKey: 'sk-test',
      baseUrl: 'https://api.openai.com/v1',
      system: systemPrompt('agent'),
      messages: [{ role: 'user', content: 'hi' }],
      maxTokens: 32,
    });
    const body = JSON.parse(reasoning.init.body) as {
      max_completion_tokens?: number;
      max_tokens?: number;
      tools: { type: string; function: { name: string; parameters: unknown } }[];
    };
    expect(body.max_completion_tokens).toBe(32);
    expect(body.max_tokens).toBeUndefined();
    expect(body.tools[0].type).toBe('function');
    expect(body.tools[0].function.parameters).toBeTruthy();
    expect(systemPrompt('plan')).toMatch(/read-only/i);
  });

  it('builds free-provider presets, OpenRouter headers, and completion URLs', () => {
    const openference = presetFor('deepseek', 'openference');
    const direct = presetFor('deepseek', 'direct');
    const gemini = presetFor('gemini');
    const groq = presetFor('groq');
    const openrouter = presetFor('openrouter');
    expect(openference).toMatchObject({
      baseUrl: 'https://api.openference.com/v1',
      model: 'deepseek-v4.1-flash-free',
    });
    expect(direct.models).toEqual(['deepseek-chat', 'deepseek-reasoner']);
    expect(chatCompletionsUrl(openference.baseUrl)).toBe('https://api.openference.com/v1/chat/completions');
    expect(chatCompletionsUrl(direct.baseUrl)).toBe('https://api.deepseek.com/v1/chat/completions');
    expect(chatCompletionsUrl(gemini.baseUrl)).toBe('https://generativelanguage.googleapis.com/v1beta/openai/chat/completions');
    expect(chatCompletionsUrl(groq.baseUrl)).toBe('https://api.groq.com/openai/v1/chat/completions');
    expect(chatCompletionsUrl(presetFor('deepseek', 'freellmapi').baseUrl)).toBe('http://localhost:3001/v1/chat/completions');

    const request = buildOpenAIRequest({
      kind: 'openrouter',
      model: openrouter.model,
      apiKey: 'sk-or-test',
      baseUrl: openrouter.baseUrl,
      system: 'sys',
      messages: [{ role: 'user', content: 'hi' }],
    });
    expect(request.url).toBe('https://openrouter.ai/api/v1/chat/completions');
    expect(request.init.headers).toMatchObject(providerHeaders('openrouter', 'sk-or-test'));
    expect(request.init.headers['X-Title']).toBe('VibeCode');
    expect(request.init.headers['HTTP-Referer']).toBe('https://vibecode.app');
    expect(JSON.parse(request.init.body).model).toBe('openrouter/free');

    const switched = applyPreset(
      normalizeSettings({ language: 'en', provider: 'anthropic' })!,
      'groq',
    );
    expect(switched.baseUrl).toBe('https://api.groq.com/openai/v1');
    expect(switched.model).toBe('openai/gpt-oss-120b');
  });

  it('formats Yandex Alice model URIs and auth headers', () => {
    expect(yandexModelUri('aliceai-llm', 'b1gfolder')).toBe('gpt://b1gfolder/aliceai-llm');
    expect(yandexModelUri('  yandexgpt/latest  ', ' b1gfolder ')).toBe('gpt://b1gfolder/yandexgpt/latest');
    expect(yandexModelUri('gpt://b1gfolder/aliceai-llm', 'other')).toBe('gpt://b1gfolder/aliceai-llm');
    expect(yandexModelUri('aliceai-llm', '   ')).toBe('aliceai-llm');

    const preset = presetFor('yandex');
    const apiKey = buildOpenAIRequest({
      kind: 'yandex',
      model: 'aliceai-llm',
      apiKey: 'AQVN-service-key',
      baseUrl: preset.baseUrl,
      folderId: 'b1gfolder',
      system: 'sys',
      messages: [{ role: 'user', content: 'hi' }],
    });
    expect(apiKey.url).toBe('https://llm.api.cloud.yandex.net/v1/chat/completions');
    expect(JSON.parse(apiKey.init.body).model).toBe('gpt://b1gfolder/aliceai-llm');
    expect(apiKey.init.headers.Authorization).toBe('Api-Key AQVN-service-key');
    expect(apiKey.init.headers['OpenAI-Project']).toBe('b1gfolder');

    const iam = buildOpenAIRequest({
      kind: 'yandex',
      model: 'gpt://b1gfolder/yandexgpt/rc',
      apiKey: 't1.iam-token',
      baseUrl: preset.baseUrl,
      folderId: 'b1gfolder',
      system: 'sys',
      messages: [{ role: 'user', content: 'hi' }],
    });
    expect(iam.init.headers.Authorization).toBe('Bearer t1.iam-token');
    expect(JSON.parse(iam.init.body).model).toBe('gpt://b1gfolder/yandexgpt/rc');
    expect(providerHeaders('yandex', 'plain-key')).toEqual({
      'content-type': 'application/json',
      Authorization: 'Api-Key plain-key',
    });
  });

  it('lists live OpenRouter free models and ignores paid ones', () => {
    expect(
      parseOpenRouterFreeModels({
        data: [
          { id: 'openai/gpt-4o', pricing: { prompt: '0.005', completion: '0.015' } },
          { id: 'google/gemma-4-31b-it:free', pricing: { prompt: '0', completion: '0' } },
          { id: 'meta/muse-ember-1.1:free' },
          { id: 'openrouter/free', pricing: { prompt: '0', completion: '0' } },
          { id: 'vendor/zero-cost', pricing: { prompt: '0', completion: 0 } },
        ],
      }),
    ).toEqual(['google/gemma-4-31b-it:free', 'meta/muse-ember-1.1:free', 'openrouter/free', 'vendor/zero-cost']);
    expect(parseOpenRouterFreeModels({ data: 'nope' })).toEqual([]);
  });

  it('parses tool calls from both providers', () => {
    expect(
      parseAnthropicResponse({
        content: [{ type: 'tool_use', id: 'a', name: 'read_file', input: { path: 'index.html' } }, { type: 'text', text: 'Looking.' }],
      }).toolCalls,
    ).toEqual([{ id: 'a', name: 'read_file', input: { path: 'index.html' } }]);
    expect(
      parseOpenAIResponse({
        choices: [{ message: { content: null, tool_calls: [{ id: 'b', function: { name: 'write_file', arguments: '{"path":"a.js","content":"1"}' } }] } }],
      }).toolCalls[0],
    ).toMatchObject({ id: 'b', name: 'write_file', input: { path: 'a.js', content: '1' } });
  });

  it('recovers a markdown tool call and ignores ordinary code fences', () => {
    const recovered = withLooseToolCalls({
      text: 'Patching styles.\n```json\n{"name":"edit_file","arguments":{"path":"styles.css","old_string":"a","new_string":"b"}}\n```',
      toolCalls: [],
    });
    expect(recovered.toolCalls[0]).toMatchObject({
      name: 'edit_file',
      input: { path: 'styles.css', old_string: 'a', new_string: 'b' },
    });
    expect(recovered.text).toContain('Patching styles.');
    expect(
      withLooseToolCalls({ text: '```css\nbody { color: red; }\n```', toolCalls: [] }).toolCalls,
    ).toEqual([]);
    expect(
      parseOpenAIResponse({
        choices: [{ message: { content: [{ type: 'text', text: 'hello' }], tool_calls: 'nope' } }],
      }),
    ).toEqual({ text: 'hello', toolCalls: [] });
  });
});

describe('agent loop', () => {
  it('executes a tool call and sends the result back to the model', async () => {
    const bodies: string[] = [];
    const fetchImpl = async (_url: string, init: { body: string }) => {
      bodies.push(init.body);
      if (bodies.length === 1) {
        return {
          ok: true,
          status: 200,
          text: async () =>
            JSON.stringify({
              content: [{ type: 'tool_use', id: 't1', name: 'write_file', input: { path: 'note.txt', content: 'shipped\n' } }],
            }),
        };
      }
      return { ok: true, status: 200, text: async () => JSON.stringify({ content: [{ type: 'text', text: 'Wrote the note.' }] }) };
    };
    const result = await runAgentLoop({
      fetchImpl,
      kind: 'anthropic',
      model: ANTHROPIC_MODELS[0],
      apiKey: 'sk-ant-test',
      history: [{ role: 'user', content: 'add a note' }],
      project: project(),
      mode: 'agent',
    });
    expect(result.text).toBe('Wrote the note.');
    expect(result.project.files.find((file) => file.path === 'note.txt')?.content).toBe('shipped\n');
    expect(result.tools[0]?.name).toBe('write_file');
    expect(bodies[1]).toContain('Wrote note.txt');
  });

  it('does not modify files when plan mode blocks a write', async () => {
    let calls = 0;
    const fetchImpl = async () => {
      calls += 1;
      if (calls === 1) {
        return {
          ok: true,
          status: 200,
          text: async () =>
            JSON.stringify({
              choices: [{ message: { content: '', tool_calls: [{ id: 't1', function: { name: 'write_file', arguments: '{"path":"x.js","content":"nope"}' } }] } }],
            }),
        };
      }
      return { ok: true, status: 200, text: async () => JSON.stringify({ choices: [{ message: { content: '1. Leave the files alone.' } }] }) };
    };
    const start = project();
    const result = await runAgentLoop({
      fetchImpl,
      kind: 'openai',
      model: 'gpt-4o',
      apiKey: 'sk-test',
      baseUrl: 'https://api.openai.com/v1',
      history: [{ role: 'user', content: 'plan it' }],
      project: start,
      mode: 'plan',
    });
    expect(result.isPlan).toBe(true);
    expect(result.project.files).toEqual(start.files);
    expect(result.tools[0]?.ok).toBe(false);
    expect(result.text).toMatch(/Leave the files/);
  });

  it('shows a plain-text reply when a free model does not return JSON', async () => {
    const result = await runAgentLoop({
      fetchImpl: async () => ({ ok: true, status: 200, text: async () => 'Here is a plain answer.' }),
      kind: 'groq',
      model: 'openai/gpt-oss-120b',
      apiKey: 'gsk-test',
      baseUrl: 'https://api.groq.com/openai/v1',
      history: [{ role: 'user', content: 'hi' }],
      project: project(),
      mode: 'agent',
    });
    expect(result.text).toBe('Here is a plain answer.');
    expect(result.tools).toEqual([]);
  });
});

describe('prompt assembly', () => {
  it('inlines attached files for the model and keeps chat history short', () => {
    const prompt = composeUserPrompt('restyle this', [{ path: 'styles.css', content: ':root {}' }], ['styles.css']);
    expect(prompt).toContain('<file path="styles.css">');
    const history = chatToModelMessages(
      [
        { role: 'user', content: 'hi', modelContent: 'hi + file' },
        { role: 'assistant', content: 'ok', tools: [{ ok: true, name: 'read_file', path: 'styles.css' }] },
      ],
      prompt,
    );
    expect(history[0]?.content).toBe('hi + file');
    expect(history[1]?.content).toContain('read_file');
    expect(history.at(-1)?.content).toContain('styles.css');
  });
});
