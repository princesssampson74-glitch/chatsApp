import { apiFetch } from '../lib/apiClient';
import type { LanguageCode } from '../types/chat';

export interface ThreadMessageInput {
  sender: string;
  content: string;
  time: string;
}

export const aiService = {
  async analyzeThread(params: {
    prompt: string;
    messagesContext: ThreadMessageInput[];
    language: LanguageCode;
  }): Promise<string> {
    const res = await apiFetch<{ answer: string }>('/api/ai/think', {
      method: 'POST',
      body: JSON.stringify(params),
    });
    return res.answer;
  },
};
