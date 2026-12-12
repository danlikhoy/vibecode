import type { ToolCard } from './tools';

export type ChatMessage = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  modelContent?: string;
  createdAt: number;
  mode?: 'agent' | 'plan';
  checkpointId?: string;
  attachments?: string[];
  tools?: ToolCard[];
  isPlan?: boolean;
  pending?: boolean;
  error?: boolean;
};
