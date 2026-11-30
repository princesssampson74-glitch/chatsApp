import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { isSupabaseActive, supabase } from '../lib/supabase';
import {
  callService,
  registerCallSignalSender,
  type CallSignalPayload,
} from '../services/callService';
import { useAuthStore } from '../store/authStore';
import { create } from 'zustand';

interface RealtimePresenceState {
  typingByConversation: Record<string, string[]>;
  setTyping: (conversationId: string, userName: string, isTyping: boolean) => void;
}

export const useRealtimeStore = create<RealtimePresenceState>((set) => ({
  typingByConversation: {},
  setTyping: (conversationId, userName, isTyping) =>
    set((state) => {
      const current = state.typingByConversation[conversationId] ?? [];
      const next = isTyping
        ? Array.from(new Set([...current, userName]))
        : current.filter((n) => n !== userName);
      return {
        typingByConversation: {
          ...state.typingByConversation,
          [conversationId]: next,
        },
      };
    }),
}));

let sharedSocket: WebSocket | null = null;
let sharedSocketToken: string | null = null;
let wsConsumers = 0;
let wsCancelled = false;
let wsReconnectTimer: number | null = null;

export function sendTypingSignal(conversationId: string, isTyping: boolean) {
  if (sharedSocket && sharedSocket.readyState === WebSocket.OPEN) {
    sharedSocket.send(JSON.stringify({ event: 'typing', conversationId, isTyping }));
  }
}

export function sendCallSignal(targetUserId: string, signal: CallSignalPayload) {
  if (sharedSocket && sharedSocket.readyState === WebSocket.OPEN) {
    sharedSocket.send(JSON.stringify({ event: 'call:signal', targetUserId, signal }));
    return;
  }
  if (isSupabaseActive() && supabase) {
    const auth = useAuthStore.getState();
    void supabase.channel('call_signal').send({
      type: 'broadcast',
      event: 'call:signal',
      payload: {
        targetUserId,
        fromUserId: auth.userId,
        fromName: auth.profile?.full_name || 'User',
        fromAvatar: auth.profile?.avatar_url ?? null,
        signal,
      },
    });
  }
}

export function useRealtime(conversationId?: string) {
  const queryClient = useQueryClient();
  const token = useAuthStore((s) => s.token);
  const userId = useAuthStore((s) => s.userId);
  const setTyping = useRealtimeStore((s) => s.setTyping);
  const queryClientRef = useRef(queryClient);
  queryClientRef.current = queryClient;

  // Effect 1: Per-conversation Supabase Realtime channel
  useEffect(() => {
    const sb = supabase;
    const supabaseActive = isSupabaseActive();
    if (!supabaseActive || !sb || !conversationId) return;

    const convChannel = sb
      .channel(`conversation:${conversationId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversationId}`,
        },
        () => {
          void queryClientRef.current.invalidateQueries({ queryKey: ['messages', conversationId] });
          void queryClientRef.current.invalidateQueries({ queryKey: ['conversations'] });
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'message_status',
        },
        () => {
          void queryClientRef.current.invalidateQueries({ queryKey: ['messages', conversationId] });
        }
      )
      .subscribe();

    return () => {
      void sb.removeChannel(convChannel);
    };
  }, [conversationId]);

  // Effect 2: Global call_signal (Supabase) OR shared WebSocket (Express)
  useEffect(() => {
    const sb = supabase;
    const supabaseActive = isSupabaseActive();
    if (supabaseActive && sb && userId) {
      registerCallSignalSender(sendCallSignal);
      const callChannel = sb
        .channel(`call_signal_${userId}`)
        .on('broadcast', { event: 'call:signal' }, ({ payload }) => {
          const data = payload as {
            targetUserId?: string;
            fromUserId?: string;
            fromName?: string;
            fromAvatar?: string | null;
            signal?: CallSignalPayload;
          };
          if (data.targetUserId === userId && data.fromUserId && data.signal) {
            void callService.handleIncomingSignal({
              fromUserId: data.fromUserId,
              fromName: data.fromName || 'User',
              fromAvatar: data.fromAvatar ?? null,
              signal: data.signal,
            });
          }
        })
        .subscribe();

      return () => {
        void sb.removeChannel(callChannel);
      };
    }

    if (!token || !userId || supabaseActive) return;

    wsConsumers += 1;
    wsCancelled = false;
    registerCallSignalSender(sendCallSignal);

    const connect = () => {
      if (wsCancelled || wsConsumers <= 0) return;
      if (
        sharedSocket &&
        sharedSocketToken === token &&
        (sharedSocket.readyState === WebSocket.OPEN || sharedSocket.readyState === WebSocket.CONNECTING)
      ) {
        return;
      }
      if (sharedSocket && sharedSocketToken !== token) {
        try {
          sharedSocket.close();
        } catch {
          // ignore
        }
        sharedSocket = null;
      }

      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/ws?token=${encodeURIComponent(token)}`;
      const ws = new WebSocket(wsUrl);
      sharedSocket = ws;
      sharedSocketToken = token;

      ws.onmessage = (evt) => {
        try {
          const payload = JSON.parse(String(evt.data)) as {
            event?: string;
            conversationId?: string;
            userName?: string;
            isTyping?: boolean;
            fromUserId?: string;
            fromName?: string;
            fromAvatar?: string | null;
            signal?: CallSignalPayload;
          };
          if (
            payload.event === 'message:new' ||
            payload.event === 'message:updated' ||
            payload.event === 'message:read'
          ) {
            if (payload.conversationId) {
              void queryClientRef.current.invalidateQueries({
                queryKey: ['messages', payload.conversationId],
              });
            }
            void queryClientRef.current.invalidateQueries({ queryKey: ['conversations'] });
          } else if (payload.event === 'group:updated') {
            if (payload.conversationId) {
              void queryClientRef.current.invalidateQueries({
                queryKey: ['messages', payload.conversationId],
              });
            }
            void queryClientRef.current.invalidateQueries({ queryKey: ['conversations'] });
            void queryClientRef.current.invalidateQueries({ queryKey: ['group'] });
          } else if (payload.event === 'presence') {
            void queryClientRef.current.invalidateQueries({ queryKey: ['conversations'] });
            void queryClientRef.current.invalidateQueries({ queryKey: ['contacts'] });
            void queryClientRef.current.invalidateQueries({ queryKey: ['contact'] });
          } else if (
            payload.event === 'typing' &&
            payload.conversationId &&
            payload.userName
          ) {
            setTyping(payload.conversationId, payload.userName, Boolean(payload.isTyping));
          } else if (payload.event === 'call:signal' && payload.fromUserId && payload.signal) {
            void callService.handleIncomingSignal({
              fromUserId: payload.fromUserId,
              fromName: payload.fromName || 'User',
              fromAvatar: payload.fromAvatar ?? null,
              signal: payload.signal,
            });
          }
        } catch {
          // Ignore malformed frame
        }
      };

      ws.onclose = () => {
        if (sharedSocket === ws) {
          sharedSocket = null;
          sharedSocketToken = null;
        }
        if (!wsCancelled && wsConsumers > 0) {
          wsReconnectTimer = window.setTimeout(connect, 2500);
        }
      };
    };

    connect();

    return () => {
      wsConsumers = Math.max(0, wsConsumers - 1);
      if (wsConsumers === 0) {
        wsCancelled = true;
        registerCallSignalSender(null);
        if (wsReconnectTimer) {
          window.clearTimeout(wsReconnectTimer);
          wsReconnectTimer = null;
        }
        if (sharedSocket) {
          const socketToClose = sharedSocket;
          sharedSocket = null;
          sharedSocketToken = null;
          socketToClose.onmessage = null;
          socketToClose.onclose = null;
          if (socketToClose.readyState === WebSocket.CONNECTING) {
            socketToClose.onopen = () => socketToClose.close();
          } else if (socketToClose.readyState === WebSocket.OPEN) {
            socketToClose.close();
          }
        }
      }
    };
  }, [token, userId, setTyping]);
}
