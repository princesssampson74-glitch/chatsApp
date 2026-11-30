import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { messageService, type SendMessagePayload } from '../services/messageService';
import { useAuthStore } from '../store/authStore';

const EMPTY_MESSAGES: Awaited<ReturnType<typeof messageService.getMessages>>['messages'] = [];

export function useMessages(conversationId: string | undefined) {
  const userId = useAuthStore((s) => s.userId);
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['messages', conversationId],
    queryFn: () => messageService.getMessages(conversationId!),
    enabled: Boolean(conversationId && userId),
  });

  const sendMutation = useMutation({
    mutationFn: (payload: SendMessagePayload) =>
      messageService.sendMessage(conversationId!, userId!, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['messages', conversationId] });
      void queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
  });

  const markReadMutation = useMutation({
    mutationFn: () => messageService.markConversationRead(conversationId!, userId!),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['messages', conversationId] });
      void queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
  });

  return {
    conversation: query.data?.conversation,
    messages: query.data?.messages ?? EMPTY_MESSAGES,
    isLoading: query.isLoading,
    error: query.error,
    sendMessage: sendMutation.mutateAsync,
    isSending: sendMutation.isPending,
    markRead: markReadMutation.mutate,
  };
}
