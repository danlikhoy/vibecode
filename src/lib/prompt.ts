import type { VFile } from './vfs';

export function composeUserPrompt(text: string, files: VFile[], attachments: string[]): string {
  if (attachments.length === 0) return text;
  const blocks = attachments.map((path) => {
    const file = files.find((item) => item.path === path);
    if (!file) return `Attached file ${path} is missing.`;
    const body = file.content.length > 12_000 ? `${file.content.slice(0, 12_000)}\n/* truncated */` : file.content;
    return `<file path="${path}">\n${body}\n</file>`;
  });
  return `${text}\n\nThe user attached these files:\n${blocks.join('\n\n')}`;
}

export type HistoryItem = {
  role: 'user' | 'assistant';
  content: string;
  modelContent?: string;
  pending?: boolean;
  tools?: { ok: boolean; name: string; path?: string }[];
};

export function chatToModelMessages(history: HistoryItem[], nextUser: string) {
  const messages: { role: 'user' | 'assistant'; content: string }[] = [];
  for (const item of history) {
    if (item.pending) continue;
    if (item.role === 'user') {
      messages.push({ role: 'user', content: item.modelContent ?? item.content });
      continue;
    }
    const notes = item.tools?.length
      ? `\n\nTools:\n${item.tools.map((tool) => `${tool.ok ? 'ok' : 'error'} ${tool.name}${tool.path ? ` ${tool.path}` : ''}`).join('\n')}`
      : '';
    messages.push({ role: 'assistant', content: `${item.content}${notes}`.trim() });
  }
  messages.push({ role: 'user', content: nextUser });
  return messages.slice(-16);
}
