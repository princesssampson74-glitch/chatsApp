import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { useAuthStore } from '../store/authStore';
import type { Database } from '../types/supabase';

function normalizeSupabaseUrl(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  try {
    return new URL(trimmed).origin;
  } catch {
    return trimmed.replace(/\\/rest\\/v1\\/?$/i, '').replace(/\\/+$/, '');
  }
}

const supabaseUrl = normalizeSupabaseUrl(import.meta.env.VITE_SUPABASE_URL as string | undefined);
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim();

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase: SupabaseClient<Database> | null = isSupabaseConfigured
  ? createClient<Database>(supabaseUrl!, supabaseAnonKey!)
  : null;

let supabaseSchemaReady = false;
let schemaStatusPromise: Promise<boolean> | null = null;

export async function ensureSupabaseSchemaStatus(): Promise<boolean> {
  if (!isSupabaseConfigured || !supabaseUrl || !supabaseAnonKey || !supabase) {
    supabaseSchemaReady = false;
    return false;
  }
  if (!schemaStatusPromise) {
    schemaStatusPromise = fetch(`${supabaseUrl}/rest/v1/profiles?select=id&limit=0`, {
      headers: {
        apikey: supabaseAnonKey,
        Authorization: `Bearer ${supabaseAnonKey}`,
      },
    })
      .then((res) => res.ok)
      .catch(() => false)
      .then((ready) => {
        supabaseSchemaReady = ready;
        return ready;
      });
  }
  return schemaStatusPromise;
}

export function isSupabaseActive(): boolean {
  return isSupabaseConfigured && Boolean(supabase) && supabaseSchemaReady &&
    useAuthStore.getState().authMode !== 'local';
}
