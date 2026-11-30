import React, { useState } from 'react';
import { BrainCircuit, Loader2, X } from 'lucide-react';
import { useTranslation } from '../../i18n/useTranslation';
import { aiService } from '../../services/aiService';
import type { Message } from '../../types/chat';
import { formatTimeShort } from '../../utils/chatLogic';
import { Button } from '../ui/Button';

interface DeepThinkModalProps {
  open: boolean;
  messages: Message[];
  onClose: () => void;
  onUseDraft: (text: string) => void;
}

export const DeepThinkModal: React.FC<DeepThinkModalProps> = ({
  open,
  messages,
  onClose,
  onUseDraft,
}) => {
  const { t, lang } = useTranslation();
  const [prompt, setPrompt] = useState('');
  const [answer, setAnswer] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  const runAnalysis = async (chosenPrompt: string) => {
    if (!chosenPrompt.trim() || loading) return;
    setLoading(true);
    setError('');
    setAnswer('');
    try {
      const context = messages
        .filter((m) => !m.is_deleted_for_all && m.content)
        .map((m) => ({
          sender: m.sender?.full_name || 'Member',
          content: m.content!,
          time: formatTimeShort(m.created_at, lang),
        }));
      const result = await aiService.analyzeThread({
        prompt: chosenPrompt,
        messagesContext: context,
        language: lang,
      });
      setAnswer(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to analyze conversation');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="deep-think-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 md:items-center md:p-4"
    >
      <div className="flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-white shadow-xl md:rounded-2xl dark:bg-[#202C33]">
        <div className="flex items-center justify-between border-b border-black/10 px-5 py-4 dark:border-white/10">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#075E54]/10 text-[#075E54] dark:bg-[#25D366]/15 dark:text-[#25D366]">
              <BrainCircuit className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2
                id="deep-think-title"
                className="font-display text-base font-semibold text-[#1E1B17] dark:text-[#F7F0E7]"
              >
                {t.conversation.aiAssistTitle}
              </h2>
              <p className="text-xs text-[#6C7B6B] dark:text-[#8696A0]">
                {t.conversation.aiAssistSubtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.close}
            className="flex h-10 w-10 items-center justify-center rounded-full text-[#6C7B6B] hover:bg-black/5 dark:text-[#8696A0]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          <div className="flex flex-wrap gap-2">
            {[
              t.conversation.aiSummarize,
              t.conversation.aiActionItems,
              t.conversation.aiDraftReply,
            ].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  setPrompt(preset);
                  void runAnalysis(preset);
                }}
                className="min-h-[38px] rounded-lg border border-[#006D2F]/25 bg-[#D1E7DD]/40 px-3 py-1.5 text-xs font-medium text-[#006D2F] hover:bg-[#D1E7DD] dark:border-[#25D366]/30 dark:bg-[#006D2F]/25 dark:text-[#6EE7B7]"
              >
                {preset}
              </button>
            ))}
          </div>

          <div className="space-y-2">
            <textarea
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={t.conversation.aiCustomPrompt}
              aria-label={t.conversation.aiCustomPrompt}
              className="w-full rounded-xl border border-[#6C7B6B]/30 bg-[#FFF8F1] p-3 text-sm text-[#1E1B17] placeholder:text-[#6C7B6B] focus:border-[#006D2F] focus:outline-none dark:border-white/15 dark:bg-[#111B21] dark:text-[#F7F0E7]"
            />
            <Button
              fullWidth
              loading={loading}
              onClick={() => void runAnalysis(prompt)}
              disabled={!prompt.trim()}
            >
              {loading ? t.conversation.aiThinking : t.conversation.aiAnalyzeBtn}
            </Button>
          </div>

          {loading && (
            <div className="flex items-center gap-2.5 rounded-xl bg-[#F0F2F5] p-4 text-sm text-[#3C4A3D] dark:bg-[#111B21] dark:text-[#D1D7DB]">
              <Loader2 className="h-4 w-4 animate-spin text-[#006D2F] dark:text-[#25D366]" />
              <span>{t.conversation.aiThinking}</span>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-[#BA1A1A]/30 bg-[#BA1A1A]/10 p-3.5 text-sm text-[#BA1A1A] dark:text-red-300"
            >
              {error}
            </div>
          )}

          {answer && (
            <div className="space-y-3 rounded-xl border border-black/10 bg-[#FFF8F1] p-4 dark:border-white/10 dark:bg-[#111B21]">
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-[#1E1B17] dark:text-[#F7F0E7]">
                {answer}
              </p>
              <Button
                variant="secondary"
                onClick={() => {
                  onUseDraft(answer);
                  onClose();
                }}
              >
                {t.conversation.aiInsertDraft}
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
