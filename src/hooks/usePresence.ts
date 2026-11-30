import { useEffect } from 'react';
import { isSupabaseActive, supabase } from '../lib/supabase';
import { useAuthStore } from '../store/authStore';
import { useRealtimeStore } from './useRealtime';

const EMPTY_TYPING_USERS: string[] = [];

export function usePresence(conversationId?: string) {
  const userId = useAuthStore((s) => s.userId);
  const typingUsers = useRealtimeStore((s) =>
    conversationId ? s.typingByConversation[conversationId] ?? EMPTY_TYPING_USERS : EMPTY_TYPING_USERS
  );

  useEffect(() => {
    const sb = supabase;
    if (!isSupabaseActive() || !sb || !conversationId || !userId) return;

    const channel = sb.channel(`presence:${conversationId}`, {
      config: { presence: { key: userId } },
    });

    channel.subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        await channel.track({ online_at: new Date().toISOString() });
      }
    });

    return () => {
      void sb.removeChannel(channel);
    };
  }, [conversationId, userId]);

  return { typingUsers };
}
