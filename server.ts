import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer } from 'node:http';
import { randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer, WebSocket } from 'ws';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import type {
  ConversationSummary,
  GroupDetail,
  GroupMemberDetail,
  GroupRow,
  LanguageCode,
  Message,
  MessageStatusRow,
  MessageType,
  Profile,
  ThemeMode,
} from './src/types/chat.ts';
import {
  canDeleteForEveryone,
  MAX_GROUP_MEMBERS,
  toggleReactionMap,
} from './src/utils/chatLogic.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface AuthRecord {
  userId: string;
  email: string | null;
  phone: string | null;
  passwordSalt: string;
  passwordHash: string;
}

interface InternalConversation {
  id: string;
  type: 'direct' | 'group';
  group_id: string | null;
  memberIds: string[];
  mutedBy: Set<string>;
  clearedBeforeBy: Map<string, number>;
  created_at: string;
  updated_at: string;
}

interface UploadedAsset {
  id: string;
  mimeType: string;
  buffer: Buffer;
  fileName: string;
}

function hashPassword(password: string, salt?: string): { salt: string; hash: string } {
  const actualSalt = salt ?? randomBytes(16).toString('hex');
  const hash = scryptSync(password, actualSalt, 64).toString('hex');
  return { salt: actualSalt, hash };
}

function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  const { hash } = hashPassword(password, salt);
  const a = Buffer.from(hash, 'hex');
  const b = Buffer.from(expectedHash, 'hex');
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

function nowIso(offsetMs: number = 0): string {
  return new Date(Date.now() + offsetMs).toISOString();
}

// Seeded server-side store for local full-stack preview
const profiles = new Map<string, Profile>();
const authRecords = new Map<string, AuthRecord>();
const sessions = new Map<string, string>(); // token -> userId
const pendingOtps = new Map<string, { code: string; expiresAt: number }>();
const conversations = new Map<string, InternalConversation>();
const groups = new Map<string, GroupRow>();
const groupMembers = new Map<string, GroupMemberDetail[]>(); // groupId -> members
const messagesByConversation = new Map<string, Message[]>();
const blockedPairs = new Set<string>(); // `${blockerId}:${blockedId}`
const uploadedAssets = new Map<string, UploadedAsset>();
const starredByUser = new Map<string, Set<string>>();
const deletedForUser = new Map<string, Set<string>>();

function seedDatabase() {
  const demoCred = hashPassword('Verdant@2026');
  const users: Array<{
    id: string;
    full_name: string;
    phone: string;
    email: string;
    about: string;
    is_online: boolean;
    last_seen_at: string | null;
  }> = [
    {
      id: 'user-ayesha',
      full_name: 'Ayesha Khan',
      phone: '+923001234567',
      email: 'ayesha@verdant.app',
      about: 'Product Designer in Lahore · Always exploring',
      is_online: true,
      last_seen_at: nowIso(),
    },
    {
      id: 'user-bilal',
      full_name: 'Bilal Ahmed',
      phone: '+923214567890',
      email: 'bilal@verdant.app',
      about: 'Full-stack engineer · Tea over coffee',
      is_online: true,
      last_seen_at: nowIso(),
    },
    {
      id: 'user-sara',
      full_name: 'Sara Tariq',
      phone: '+923339876543',
      email: 'sara@verdant.app',
      about: 'Visual designer & editorial craft',
      is_online: true,
      last_seen_at: nowIso(),
    },
    {
      id: 'user-omar',
      full_name: 'Omar Farooq',
      phone: '+923451122334',
      email: 'omar@verdant.app',
      about: 'In meetings until 5 PM',
      is_online: false,
      last_seen_at: nowIso(-14 * 60 * 1000),
    },
    {
      id: 'user-zainab',
      full_name: 'Zainab Malik',
      phone: '+923127788990',
      email: 'zainab@verdant.app',
      about: 'Available for collaboration',
      is_online: true,
      last_seen_at: nowIso(),
    },
    {
      id: 'user-hamza',
      full_name: 'Hamza Raza',
      phone: '+923016655443',
      email: 'hamza@verdant.app',
      about: 'Karachi → Islamabad',
      is_online: false,
      last_seen_at: nowIso(-48 * 60 * 1000),
    },
  ];

  for (const u of users) {
    profiles.set(u.id, {
      id: u.id,
      phone: u.phone,
      email: u.email,
      full_name: u.full_name,
      avatar_url: null,
      about: u.about,
      language: 'en',
      theme: 'light',
      last_seen_visibility: 'everyone',
      avatar_visibility: 'everyone',
      about_visibility: 'everyone',
      read_receipts_enabled: true,
      is_online: u.is_online,
      last_seen_at: u.last_seen_at,
      created_at: nowIso(-7 * 24 * 3600 * 1000),
      updated_at: nowIso(),
    });
    authRecords.set(u.id, {
      userId: u.id,
      email: u.email,
      phone: u.phone,
      passwordSalt: demoCred.salt,
      passwordHash: demoCred.hash,
    });
  }

  // Direct chat 1: Ayesha <-> Bilal
  const conv1: InternalConversation = {
    id: 'conv-ayesha-bilal',
    type: 'direct',
    group_id: null,
    memberIds: ['user-ayesha', 'user-bilal'],
    mutedBy: new Set(),
    clearedBeforeBy: new Map(),
    created_at: nowIso(-2 * 24 * 3600 * 1000),
    updated_at: nowIso(-5 * 60 * 1000),
  };
  conversations.set(conv1.id, conv1);
  messagesByConversation.set(conv1.id, [
    {
      id: 'msg-101',
      conversation_id: conv1.id,
      sender_id: 'user-bilal',
      type: 'text',
      content: 'Assalam-o-Alaikum Ayesha! Did the new layout tests pass?',
      media_url: null,
      media_type: null,
      media_size: null,
      voice_duration: null,
      reply_to_id: null,
      is_deleted_for_all: false,
      deleted_for_sender: false,
      created_at: nowIso(-32 * 60 * 1000),
      updated_at: nowIso(-32 * 60 * 1000),
      statuses: [
        {
          id: 'st-101',
          message_id: 'msg-101',
          recipient_id: 'user-ayesha',
          delivered_at: nowIso(-31 * 60 * 1000),
          read_at: nowIso(-30 * 60 * 1000),
        },
      ],
    },
    {
      id: 'msg-102',
      conversation_id: conv1.id,
      sender_id: 'user-ayesha',
      type: 'text',
      content: 'Walaikum Assalam! Yes, both RTL bubble flipping and dark mode tokens look super crisp.',
      media_url: null,
      media_type: null,
      media_size: null,
      voice_duration: null,
      reply_to_id: 'msg-101',
      is_deleted_for_all: false,
      deleted_for_sender: false,
      created_at: nowIso(-18 * 60 * 1000),
      updated_at: nowIso(-18 * 60 * 1000),
      statuses: [
        {
          id: 'st-102',
          message_id: 'msg-102',
          recipient_id: 'user-bilal',
          delivered_at: nowIso(-17 * 60 * 1000),
          read_at: nowIso(-16 * 60 * 1000),
        },
      ],
    },
    {
      id: 'msg-103',
      conversation_id: conv1.id,
      sender_id: 'user-bilal',
      type: 'text',
      content: 'Sounds great! Let us do the design review today at 6 PM.',
      media_url: null,
      media_type: null,
      media_size: null,
      voice_duration: null,
      reply_to_id: null,
      is_deleted_for_all: false,
      deleted_for_sender: false,
      created_at: nowIso(-5 * 60 * 1000),
      updated_at: nowIso(-5 * 60 * 1000),
      statuses: [
        {
          id: 'st-103',
          message_id: 'msg-103',
          recipient_id: 'user-ayesha',
          delivered_at: nowIso(-5 * 60 * 1000),
          read_at: nowIso(-4 * 60 * 1000),
        },
      ],
    },
  ]);

  // Direct chat 2: Ayesha <-> Sara (has 2 unread messages)
  const conv2: InternalConversation = {
    id: 'conv-ayesha-sara',
    type: 'direct',
    group_id: null,
    memberIds: ['user-ayesha', 'user-sara'],
    mutedBy: new Set(),
    clearedBeforeBy: new Map(),
    created_at: nowIso(-24 * 3600 * 1000),
    updated_at: nowIso(-2 * 60 * 1000),
  };
  conversations.set(conv2.id, conv2);
  messagesByConversation.set(conv2.id, [
    {
      id: 'msg-201',
      conversation_id: conv2.id,
      sender_id: 'user-sara',
      type: 'text',
      content: 'Hey Ayesha, I uploaded the revised brand guidelines for the messaging release.',
      media_url: null,
      media_type: null,
      media_size: null,
      voice_duration: null,
      reply_to_id: null,
      is_deleted_for_all: false,
      deleted_for_sender: false,
      created_at: nowIso(-3 * 60 * 1000),
      updated_at: nowIso(-3 * 60 * 1000),
      statuses: [
        {
          id: 'st-201',
          message_id: 'msg-201',
          recipient_id: 'user-ayesha',
          delivered_at: nowIso(-3 * 60 * 1000),
          read_at: null,
        },
      ],
    },
    {
      id: 'msg-202',
      conversation_id: conv2.id,
      sender_id: 'user-sara',
      type: 'text',
      content: 'Let me know once you check the typography spacing on mobile.',
      media_url: null,
      media_type: null,
      media_size: null,
      voice_duration: null,
      reply_to_id: null,
      is_deleted_for_all: false,
      deleted_for_sender: false,
      created_at: nowIso(-2 * 60 * 1000),
      updated_at: nowIso(-2 * 60 * 1000),
      statuses: [
        {
          id: 'st-202',
          message_id: 'msg-202',
          recipient_id: 'user-ayesha',
          delivered_at: nowIso(-2 * 60 * 1000),
          read_at: null,
        },
      ],
    },
  ]);

  // Direct chat 3: Ayesha <-> Omar
  const conv3: InternalConversation = {
    id: 'conv-ayesha-omar',
    type: 'direct',
    group_id: null,
    memberIds: ['user-ayesha', 'user-omar'],
    mutedBy: new Set(),
    clearedBeforeBy: new Map(),
    created_at: nowIso(-3 * 24 * 3600 * 1000),
    updated_at: nowIso(-25 * 3600 * 1000),
  };
  conversations.set(conv3.id, conv3);
  messagesByConversation.set(conv3.id, [
    {
      id: 'msg-301',
      conversation_id: conv3.id,
      sender_id: 'user-ayesha',
      type: 'text',
      content: 'Can we sync tomorrow morning on the Cloudflare deployment checklist?',
      media_url: null,
      media_type: null,
      media_size: null,
      voice_duration: null,
      reply_to_id: null,
      is_deleted_for_all: false,
      deleted_for_sender: false,
      created_at: nowIso(-25 * 3600 * 1000),
      updated_at: nowIso(-25 * 3600 * 1000),
      statuses: [
        {
          id: 'st-301',
          message_id: 'msg-301',
          recipient_id: 'user-omar',
          delivered_at: nowIso(-24 * 3600 * 1000),
          read_at: null,
        },
      ],
    },
  ]);

  // Group chat: Lahore Design Circle
  const groupId = 'group-lahore-design';
  const groupRow: GroupRow = {
    id: groupId,
    name: 'Lahore Design Circle',
    avatar_url: null,
    description: 'Product design, mobile craft, and real-time engineering discussions.',
    created_by: 'user-ayesha',
    created_at: nowIso(-5 * 24 * 3600 * 1000),
    updated_at: nowIso(-10 * 60 * 1000),
  };
  groups.set(groupId, groupRow);

  const memberSeeds: Array<{ userId: string; isAdmin: boolean }> = [
    { userId: 'user-ayesha', isAdmin: true },
    { userId: 'user-bilal', isAdmin: false },
    { userId: 'user-sara', isAdmin: true },
    { userId: 'user-zainab', isAdmin: false },
  ];

  groupMembers.set(
    groupId,
    memberSeeds.map((m) => ({
      id: `gm-${m.userId}`,
      group_id: groupId,
      user_id: m.userId,
      is_admin: m.isAdmin,
      joined_at: nowIso(-5 * 24 * 3600 * 1000),
      invited_by: 'user-ayesha',
      profile: profiles.get(m.userId)!,
    }))
  );

  const conv4: InternalConversation = {
    id: 'conv-group-lahore',
    type: 'group',
    group_id: groupId,
    memberIds: memberSeeds.map((m) => m.userId),
    mutedBy: new Set(),
    clearedBeforeBy: new Map(),
    created_at: nowIso(-5 * 24 * 3600 * 1000),
    updated_at: nowIso(-10 * 60 * 1000),
  };
  conversations.set(conv4.id, conv4);
  messagesByConversation.set(conv4.id, [
    {
      id: 'msg-401',
      conversation_id: conv4.id,
      sender_id: 'user-ayesha',
      type: 'system',
      content: 'Ayesha Khan created group "Lahore Design Circle"',
      media_url: null,
      media_type: null,
      media_size: null,
      voice_duration: null,
      reply_to_id: null,
      is_deleted_for_all: false,
      deleted_for_sender: false,
      created_at: nowIso(-4 * 24 * 3600 * 1000),
      updated_at: nowIso(-4 * 24 * 3600 * 1000),
      statuses: [],
    },
    {
      id: 'msg-402',
      conversation_id: conv4.id,
      sender_id: 'user-zainab',
      type: 'text',
      content: 'Welcome everyone! Let us share our accessibility audit notes here.',
      media_url: null,
      media_type: null,
      media_size: null,
      voice_duration: null,
      reply_to_id: null,
      is_deleted_for_all: false,
      deleted_for_sender: false,
      created_at: nowIso(-35 * 60 * 1000),
      updated_at: nowIso(-35 * 60 * 1000),
      statuses: [
        {
          id: 'st-402-a',
          message_id: 'msg-402',
          recipient_id: 'user-ayesha',
          delivered_at: nowIso(-34 * 60 * 1000),
          read_at: nowIso(-33 * 60 * 1000),
        },
      ],
    },
    {
      id: 'msg-403',
      conversation_id: conv4.id,
      sender_id: 'user-sara',
      type: 'text',
      content: 'All 44px touch targets and contrast ratios look great on mobile!',
      media_url: null,
      media_type: null,
      media_size: null,
      voice_duration: null,
      reply_to_id: null,
      is_deleted_for_all: false,
      deleted_for_sender: false,
      created_at: nowIso(-10 * 60 * 1000),
      updated_at: nowIso(-10 * 60 * 1000),
      statuses: [
        {
          id: 'st-403-a',
          message_id: 'msg-403',
          recipient_id: 'user-ayesha',
          delivered_at: nowIso(-10 * 60 * 1000),
          read_at: null,
        },
      ],
    },
  ]);
}

seedDatabase();

// WebSocket connections per user
const wsClientsByUser = new Map<string, Set<WebSocket>>();

function broadcastToUsers(userIds: string[], payload: Record<string, unknown>) {
  const encoded = JSON.stringify(payload);
  for (const uid of userIds) {
    const sockets = wsClientsByUser.get(uid);
    if (!sockets) continue;
    for (const socket of sockets) {
      if (socket.readyState === WebSocket.OPEN) {
        socket.send(encoded);
      }
    }
  }
}

function hydrateMessage(raw: Message, viewerId: string, allMessages: Message[]): Message {
  const senderProfile = profiles.get(raw.sender_id);
  const replyTarget = raw.reply_to_id
    ? allMessages.find((m) => m.id === raw.reply_to_id)
    : undefined;
  const replySender = replyTarget ? profiles.get(replyTarget.sender_id) : undefined;
  const starredSet = starredByUser.get(viewerId);
  const deletedSet = deletedForUser.get(viewerId);

  return {
    ...raw,
    content: raw.is_deleted_for_all ? null : raw.content,
    media_url: raw.is_deleted_for_all ? null : raw.media_url,
    sender: senderProfile
      ? {
          id: senderProfile.id,
          full_name: senderProfile.full_name,
          avatar_url: senderProfile.avatar_url,
        }
      : undefined,
    reply_to: replyTarget
      ? {
          id: replyTarget.id,
          sender_id: replyTarget.sender_id,
          type: replyTarget.type,
          content: replyTarget.is_deleted_for_all ? null : replyTarget.content,
          sender_name: replySender?.full_name ?? 'User',
        }
      : undefined,
    starred: starredSet?.has(raw.id) ?? false,
    deleted_for_user: deletedSet?.has(raw.id) ?? false,
  };
}

function buildConversationSummary(conv: InternalConversation, viewerId: string): ConversationSummary {
  const clearedAt = conv.clearedBeforeBy.get(viewerId) ?? 0;
  const deletedSet = deletedForUser.get(viewerId);
  const rawMessages = (messagesByConversation.get(conv.id) ?? []).filter((m) => {
    if (Date.parse(m.created_at) <= clearedAt) return false;
    if (m.deleted_for_sender && m.sender_id === viewerId) return false;
    if (deletedSet?.has(m.id)) return false;
    return true;
  });

  const lastRaw = rawMessages[rawMessages.length - 1] ?? null;
  const lastMessage = lastRaw ? hydrateMessage(lastRaw, viewerId, rawMessages) : null;

  const unreadCount = rawMessages.filter((m) => {
    if (m.sender_id === viewerId || m.type === 'system') return false;
    const myStatus = m.statuses?.find((s) => s.recipient_id === viewerId);
    return !myStatus?.read_at;
  }).length;

  if (conv.type === 'group' && conv.group_id) {
    const grp = groups.get(conv.group_id) ?? null;
    const members = groupMembers.get(conv.group_id) ?? [];
    return {
      id: conv.id,
      type: 'group',
      group_id: conv.group_id,
      title: grp?.name ?? 'Group',
      avatar_url: grp?.avatar_url ?? null,
      other_user: null,
      group: grp,
      member_count: members.length,
      last_message: lastMessage,
      unread_count: unreadCount,
      is_muted: conv.mutedBy.has(viewerId),
      updated_at: conv.updated_at,
    };
  }

  const otherId = conv.memberIds.find((id) => id !== viewerId) ?? viewerId;
  const other = profiles.get(otherId) ?? null;
  return {
    id: conv.id,
    type: 'direct',
    group_id: null,
    title: other?.full_name ?? 'Contact',
    avatar_url: other?.avatar_url ?? null,
    other_user: other,
    group: null,
    member_count: conv.memberIds.length,
    last_message: lastMessage,
    unread_count: unreadCount,
    is_muted: conv.mutedBy.has(viewerId),
    updated_at: conv.updated_at,
  };
}

function isBlockedBetween(userA: string, userB: string): boolean {
  return blockedPairs.has(`${userA}:${userB}`) || blockedPairs.has(`${userB}:${userA}`);
}

interface AuthedRequest extends Request {
  userId?: string;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  const userId = sessions.get(token);
  if (!userId || !profiles.has(userId)) {
    res.status(401).json({ error: 'Invalid or expired session' });
    return;
  }
  req.userId = userId;
  next();
}

function issueSession(userId: string): string {
  const token = randomBytes(32).toString('hex');
  sessions.set(token, userId);
  return token;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '30mb' }));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Server-side Supabase schema readiness check (avoids browser 404 console noise when tables aren't deployed yet)
  let cachedSupabaseStatus: { checkedAt: number; configured: boolean; schemaReady: boolean } | null = null;
  app.get('/api/supabase-status', async (_req, res) => {
    const rawUrl = process.env.VITE_SUPABASE_URL?.trim();
    const anonKey = process.env.VITE_SUPABASE_ANON_KEY?.trim();
    if (!rawUrl || !anonKey) {
      res.json({ configured: false, schemaReady: false });
      return;
    }

    if (cachedSupabaseStatus && Date.now() - cachedSupabaseStatus.checkedAt < 60_000) {
      res.json({
        configured: cachedSupabaseStatus.configured,
        schemaReady: cachedSupabaseStatus.schemaReady,
      });
      return;
    }

    let schemaReady = false;
    try {
      const origin = new URL(rawUrl).origin;
      const probe = await fetch(`${origin}/rest/v1/profiles?select=id&limit=1`, {
        headers: {
          apikey: anonKey,
          Authorization: `Bearer ${anonKey}`,
        },
      });
      schemaReady = probe.ok;
    } catch {
      schemaReady = false;
    }

    cachedSupabaseStatus = { checkedAt: Date.now(), configured: true, schemaReady };
    res.json({ configured: true, schemaReady });
  });

  // Auth routes
  app.post('/api/auth/phone/send-otp', (req, res) => {
    const { phone } = req.body as { phone?: string };
    const clean = typeof phone === 'string' ? phone.replace(/\s+/g, '') : '';
    if (!/^\+?\d{10,15}$/.test(clean)) {
      res.status(400).json({ error: 'Invalid phone number' });
      return;
    }
    const normalized = clean.startsWith('+') ? clean : `+${clean}`;
    pendingOtps.set(normalized, {
      code: '123456',
      expiresAt: Date.now() + 5 * 60 * 1000,
    });
    res.json({ ok: true, phone: normalized });
  });

  app.post('/api/auth/phone/verify-otp', (req, res) => {
    const { phone, code } = req.body as { phone?: string; code?: string };
    const normalized = typeof phone === 'string' ? phone.replace(/\s+/g, '') : '';
    const cleanPhone = normalized.startsWith('+') ? normalized : `+${normalized}`;
    const entry = pendingOtps.get(cleanPhone);

    if (!code || !/^\d{6}$/.test(code) || !entry || entry.code !== code || Date.now() > entry.expiresAt) {
      res.status(400).json({ error: 'Invalid or expired OTP code' });
      return;
    }
    pendingOtps.delete(cleanPhone);

    let existingProfile: Profile | undefined;
    for (const p of profiles.values()) {
      if (p.phone === cleanPhone) {
        existingProfile = p;
        break;
      }
    }

    let isNewUser = false;
    if (!existingProfile) {
      isNewUser = true;
      const userId = `user-${randomUUID()}`;
      existingProfile = {
        id: userId,
        phone: cleanPhone,
        email: null,
        full_name: `User ${cleanPhone.slice(-4)}`,
        avatar_url: null,
        about: 'Hey there! I am using CHATS APP',
        language: 'en',
        theme: 'light',
        last_seen_visibility: 'everyone',
        avatar_visibility: 'everyone',
        about_visibility: 'everyone',
        read_receipts_enabled: true,
        is_online: true,
        last_seen_at: nowIso(),
        created_at: nowIso(),
        updated_at: nowIso(),
      };
      profiles.set(userId, existingProfile);
      const cred = hashPassword(randomBytes(16).toString('hex'));
      authRecords.set(userId, {
        userId,
        email: null,
        phone: cleanPhone,
        passwordSalt: cred.salt,
        passwordHash: cred.hash,
      });

      // Seed a friendly welcome conversation so new phone users immediately have an active thread
      const welcomeConvId = `conv-welcome-${userId}`;
      const welcomeConv: InternalConversation = {
        id: welcomeConvId,
        type: 'direct',
        group_id: null,
        memberIds: [userId, 'user-ayesha'],
        mutedBy: new Set(),
        clearedBeforeBy: new Map(),
        created_at: nowIso(),
        updated_at: nowIso(),
      };
      conversations.set(welcomeConvId, welcomeConv);
      const welcomeMsgId = `msg-${randomUUID()}`;
      messagesByConversation.set(welcomeConvId, [
        {
          id: welcomeMsgId,
          conversation_id: welcomeConvId,
          sender_id: 'user-ayesha',
          type: 'text',
          content: 'Assalam-o-Alaikum! Welcome to CHATS APP. Feel free to reply here or start a new chat or group anytime.',
          media_url: null,
          media_type: null,
          media_size: null,
          voice_duration: null,
          reply_to_id: null,
          is_deleted_for_all: false,
          deleted_for_sender: false,
          created_at: nowIso(),
          updated_at: nowIso(),
          statuses: [
            {
              id: `st-${randomUUID()}`,
              message_id: welcomeMsgId,
              recipient_id: userId,
              delivered_at: nowIso(),
              read_at: null,
            },
          ],
        },
      ]);
    } else {
      existingProfile.is_online = true;
      existingProfile.last_seen_at = nowIso();
    }

    const token = issueSession(existingProfile.id);
    res.json({ token, userId: existingProfile.id, profile: existingProfile, isNewUser });
  });

  app.post('/api/auth/email/login', (req, res) => {
    const { email, password } = req.body as { email?: string; password?: string };
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (!cleanEmail || typeof password !== 'string' || !password) {
      res.status(400).json({ error: 'Email and password are required' });
      return;
    }

    let matchedRecord: AuthRecord | undefined;
    for (const rec of authRecords.values()) {
      if (rec.email?.toLowerCase() === cleanEmail) {
        matchedRecord = rec;
        break;
      }
    }

    if (!matchedRecord || !verifyPassword(password, matchedRecord.passwordSalt, matchedRecord.passwordHash)) {
      res.status(401).json({ error: 'Incorrect email or password' });
      return;
    }

    const profile = profiles.get(matchedRecord.userId)!;
    profile.is_online = true;
    profile.last_seen_at = nowIso();
    const token = issueSession(profile.id);
    res.json({ token, userId: profile.id, profile, isNewUser: false });
  });

  app.post('/api/auth/email/register', (req, res) => {
    const { full_name, email, password } = req.body as {
      full_name?: string;
      email?: string;
      password?: string;
    };
    const cleanName = typeof full_name === 'string' ? full_name.trim() : '';
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (!cleanName || !cleanEmail || typeof password !== 'string' || password.length < 6) {
      res.status(400).json({ error: 'Valid name, email, and 6+ char password are required' });
      return;
    }

    for (const rec of authRecords.values()) {
      if (rec.email?.toLowerCase() === cleanEmail) {
        res.status(409).json({ error: 'An account with this email already exists' });
        return;
      }
    }

    const userId = `user-${randomUUID()}`;
    const newProfile: Profile = {
      id: userId,
      phone: null,
      email: cleanEmail,
      full_name: cleanName.slice(0, 25),
      avatar_url: null,
      about: 'Hey there! I am using CHATS APP',
      language: 'en',
      theme: 'light',
      last_seen_visibility: 'everyone',
      avatar_visibility: 'everyone',
      about_visibility: 'everyone',
      read_receipts_enabled: true,
      is_online: true,
      last_seen_at: nowIso(),
      created_at: nowIso(),
      updated_at: nowIso(),
    };
    profiles.set(userId, newProfile);
    const cred = hashPassword(password);
    authRecords.set(userId, {
      userId,
      email: cleanEmail,
      phone: null,
      passwordSalt: cred.salt,
      passwordHash: cred.hash,
    });

    const welcomeConvId = `conv-welcome-${userId}`;
    const welcomeConv: InternalConversation = {
      id: welcomeConvId,
      type: 'direct',
      group_id: null,
      memberIds: [userId, 'user-ayesha'],
      mutedBy: new Set(),
      clearedBeforeBy: new Map(),
      created_at: nowIso(),
      updated_at: nowIso(),
    };
    conversations.set(welcomeConvId, welcomeConv);
    const welcomeMsgId = `msg-${randomUUID()}`;
    messagesByConversation.set(welcomeConvId, [
      {
        id: welcomeMsgId,
        conversation_id: welcomeConvId,
        sender_id: 'user-ayesha',
        type: 'text',
        content: 'Assalam-o-Alaikum! Welcome to CHATS APP. Feel free to reply here or start a new chat or group anytime.',
        media_url: null,
        media_type: null,
        media_size: null,
        voice_duration: null,
        reply_to_id: null,
        is_deleted_for_all: false,
        deleted_for_sender: false,
        created_at: nowIso(),
        updated_at: nowIso(),
        statuses: [
          {
            id: `st-${randomUUID()}`,
            message_id: welcomeMsgId,
            recipient_id: userId,
            delivered_at: nowIso(),
            read_at: null,
          },
        ],
      },
    ]);

    const token = issueSession(userId);
    res.status(201).json({ token, userId, profile: newProfile, isNewUser: true });
  });

  app.post('/api/auth/email/reset', (req, res) => {
    const { email } = req.body as { email?: string };
    if (!email || typeof email !== 'string' || !email.includes('@')) {
      res.status(400).json({ error: 'Valid email is required' });
      return;
    }
    res.json({ ok: true });
  });

  app.post('/api/auth/demo', (_req, res) => {
    const profile = profiles.get('user-ayesha')!;
    profile.is_online = true;
    profile.last_seen_at = nowIso();
    const token = issueSession(profile.id);
    res.json({ token, userId: profile.id, profile, isNewUser: false });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    const profile = profiles.get(req.userId!);
    res.json({ profile });
  });

  app.post('/api/auth/logout', requireAuth, (req: AuthedRequest, res) => {
    const token = req.headers.authorization?.slice('Bearer '.length).trim();
    if (token) sessions.delete(token);
    res.json({ ok: true });
  });

  // Account security routes
  app.patch('/api/auth/account/phone', requireAuth, (req: AuthedRequest, res) => {
    const profile = profiles.get(req.userId!);
    if (!profile) {
      res.status(404).json({ error: 'Profile not found' });
      return;
    }
    const { phone, code } = req.body as { phone?: string; code?: string };
    const clean = typeof phone === 'string' ? phone.replace(/\s+/g, '') : '';
    const normalized = clean.startsWith('+') ? clean : `+${clean}`;
    const entry = pendingOtps.get(normalized);
    if (!code || !entry || entry.code !== code || Date.now() > entry.expiresAt) {
      res.status(400).json({ error: 'Invalid or expired OTP code' });
      return;
    }
    pendingOtps.delete(normalized);
    profile.phone = normalized;
    profile.updated_at = nowIso();
    const rec = authRecords.get(profile.id);
    if (rec) rec.phone = normalized;
    res.json({ profile });
  });

  app.patch('/api/auth/account/email', requireAuth, (req: AuthedRequest, res) => {
    const profile = profiles.get(req.userId!);
    if (!profile) {
      res.status(404).json({ error: 'Profile not found' });
      return;
    }
    const { email } = req.body as { email?: string };
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (!cleanEmail || !cleanEmail.includes('@')) {
      res.status(400).json({ error: 'Valid email is required' });
      return;
    }
    for (const [id, p] of profiles.entries()) {
      if (id !== profile.id && p.email?.toLowerCase() === cleanEmail) {
        res.status(409).json({ error: 'Email already in use' });
        return;
      }
    }
    profile.email = cleanEmail;
    profile.updated_at = nowIso();
    const rec = authRecords.get(profile.id);
    if (rec) rec.email = cleanEmail;
    res.json({ profile });
  });

  app.patch('/api/auth/account/password', requireAuth, (req: AuthedRequest, res) => {
    const rec = authRecords.get(req.userId!);
    if (!rec) {
      res.status(404).json({ error: 'Account record not found' });
      return;
    }
    const { currentPassword, newPassword } = req.body as {
      currentPassword?: string;
      newPassword?: string;
    };
    if (typeof newPassword !== 'string' || newPassword.length < 6) {
      res.status(400).json({ error: 'New password must be at least 6 characters' });
      return;
    }
    if (rec.email && typeof currentPassword === 'string' && currentPassword.length > 0) {
      if (!verifyPassword(currentPassword, rec.passwordSalt, rec.passwordHash)) {
        res.status(400).json({ error: 'Current password is incorrect' });
        return;
      }
    }
    const nextCred = hashPassword(newPassword);
    rec.passwordSalt = nextCred.salt;
    rec.passwordHash = nextCred.hash;
    res.json({ ok: true });
  });

  app.delete('/api/auth/account', requireAuth, (req: AuthedRequest, res) => {
    const userId = req.userId!;
    const token = req.headers.authorization?.slice('Bearer '.length).trim();
    if (token) sessions.delete(token);
    profiles.delete(userId);
    authRecords.delete(userId);
    starredByUser.delete(userId);
    deletedForUser.delete(userId);
    res.json({ ok: true });
  });

  // Profile routes
  app.get('/api/profiles', requireAuth, (req: AuthedRequest, res) => {
    const viewerId = req.userId!;
    const list = Array.from(profiles.values()).filter((p) => p.id !== viewerId);
    res.json({ profiles: list });
  });

  app.get('/api/profiles/lookup', requireAuth, (req: AuthedRequest, res) => {
    const viewerId = req.userId!;
    const raw = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    if (!raw) {
      res.status(400).json({ error: 'Phone number or email is required' });
      return;
    }
    const lower = raw.toLowerCase();
    const digits = raw.replace(/\D/g, '');
    let match: Profile | null = null;
    for (const p of profiles.values()) {
      if (p.id === viewerId) continue;
      if (p.email && p.email.toLowerCase() === lower) {
        match = p;
        break;
      }
      if (p.phone) {
        const pDigits = p.phone.replace(/\D/g, '');
        if (p.phone === raw || (digits.length >= 7 && pDigits.endsWith(digits.slice(-10)))) {
          match = p;
          break;
        }
      }
    }
    res.json({ profile: match });
  });

  app.get('/api/profiles/:id', requireAuth, (req: AuthedRequest, res) => {
    const profile = profiles.get(String(req.params.id));
    if (!profile) {
      res.status(404).json({ error: 'Contact not found' });
      return;
    }
    res.json({ profile });
  });

  app.patch('/api/profiles/me', requireAuth, (req: AuthedRequest, res) => {
    const profile = profiles.get(req.userId!);
    if (!profile) {
      res.status(404).json({ error: 'Profile not found' });
      return;
    }
    const body = req.body as Partial<Profile>;
    if (typeof body.full_name === 'string' && body.full_name.trim()) {
      profile.full_name = body.full_name.trim().slice(0, 25);
    }
    if (typeof body.about === 'string') {
      profile.about = body.about.trim().slice(0, 139);
    }
    if (body.avatar_url === null || typeof body.avatar_url === 'string') {
      profile.avatar_url = body.avatar_url;
    }
    if (body.language === 'en' || body.language === 'ur') {
      profile.language = body.language as LanguageCode;
    }
    if (body.theme === 'light' || body.theme === 'dark' || body.theme === 'system') {
      profile.theme = body.theme as ThemeMode;
    }
    if (
      body.last_seen_visibility === 'everyone' ||
      body.last_seen_visibility === 'contacts' ||
      body.last_seen_visibility === 'nobody'
    ) {
      profile.last_seen_visibility = body.last_seen_visibility;
    }
    if (body.avatar_visibility === 'everyone' || body.avatar_visibility === 'contacts') {
      profile.avatar_visibility = body.avatar_visibility;
    }
    if (body.about_visibility === 'everyone' || body.about_visibility === 'contacts') {
      profile.about_visibility = body.about_visibility;
    }
    if (typeof body.read_receipts_enabled === 'boolean') {
      profile.read_receipts_enabled = body.read_receipts_enabled;
    }
    profile.updated_at = nowIso();

    // Update profile reference inside groupMembers
    for (const members of groupMembers.values()) {
      for (const m of members) {
        if (m.user_id === profile.id) {
          m.profile = { ...profile };
        }
      }
    }

    res.json({ profile });
  });

  // Conversation routes
  app.get('/api/conversations', requireAuth, (req: AuthedRequest, res) => {
    const viewerId = req.userId!;
    const list: ConversationSummary[] = [];
    for (const conv of conversations.values()) {
      if (conv.memberIds.includes(viewerId)) {
        list.push(buildConversationSummary(conv, viewerId));
      }
    }
    list.sort((a, b) => Date.parse(b.updated_at) - Date.parse(a.updated_at));
    res.json({ conversations: list });
  });

  app.post('/api/conversations/direct', requireAuth, (req: AuthedRequest, res) => {
    const viewerId = req.userId!;
    const { targetUserId } = req.body as { targetUserId?: string };
    if (!targetUserId || !profiles.has(targetUserId) || targetUserId === viewerId) {
      res.status(400).json({ error: 'Invalid target user' });
      return;
    }
    for (const conv of conversations.values()) {
      if (
        conv.type === 'direct' &&
        conv.memberIds.includes(viewerId) &&
        conv.memberIds.includes(targetUserId)
      ) {
        res.json({ conversation: buildConversationSummary(conv, viewerId) });
        return;
      }
    }

    const convId = `conv-${randomUUID()}`;
    const newConv: InternalConversation = {
      id: convId,
      type: 'direct',
      group_id: null,
      memberIds: [viewerId, targetUserId],
      mutedBy: new Set(),
      clearedBeforeBy: new Map(),
      created_at: nowIso(),
      updated_at: nowIso(),
    };
    conversations.set(convId, newConv);
    messagesByConversation.set(convId, []);
    res.status(201).json({ conversation: buildConversationSummary(newConv, viewerId) });
  });

  app.get('/api/conversations/:id/messages', requireAuth, (req: AuthedRequest, res) => {
    const viewerId = req.userId!;
    const conv = conversations.get(String(req.params.id));
    if (!conv || !conv.memberIds.includes(viewerId)) {
      res.status(404).json({ error: 'Conversation not found' });
      return;
    }
    const clearedAt = conv.clearedBeforeBy.get(viewerId) ?? 0;
    const deletedSet = deletedForUser.get(viewerId);
    const all = messagesByConversation.get(conv.id) ?? [];
    const visible = all
      .filter((m) => {
        if (Date.parse(m.created_at) <= clearedAt) return false;
        if (m.deleted_for_sender && m.sender_id === viewerId) return false;
        if (deletedSet?.has(m.id)) return false;
        return true;
      })
      .map((m) => hydrateMessage(m, viewerId, all));

    res.json({
      conversation: buildConversationSummary(conv, viewerId),
      messages: visible,
    });
  });

  app.post('/api/conversations/:id/messages', requireAuth, (req: AuthedRequest, res) => {
    const viewerId = req.userId!;
    const conv = conversations.get(String(req.params.id));
    if (!conv || !conv.memberIds.includes(viewerId)) {
      res.status(404).json({ error: 'Conversation not found' });
      return;
    }

    if (conv.type === 'direct') {
      const otherId = conv.memberIds.find((id) => id !== viewerId);
      if (otherId && isBlockedBetween(viewerId, otherId)) {
        res.status(403).json({ error: 'Cannot message a blocked contact' });
        return;
      }
    }

    const body = req.body as {
      type?: MessageType;
      content?: string | null;
      media_url?: string | null;
      media_type?: string | null;
      media_size?: number | null;
      voice_duration?: number | null;
      reply_to_id?: string | null;
    };

    const msgType: MessageType = body.type ?? 'text';
    const content = typeof body.content === 'string' ? body.content.trim() : null;
    if ((msgType === 'text' || msgType === 'location' || msgType === 'sticker') && !content) {
      res.status(400).json({ error: 'Message content cannot be empty' });
      return;
    }

    const msgId = `msg-${randomUUID()}`;
    const timestamp = nowIso();
    const recipients = conv.memberIds.filter((id) => id !== viewerId);
    const statuses: MessageStatusRow[] = recipients.map((rid) => ({
      id: `st-${randomUUID()}`,
      message_id: msgId,
      recipient_id: rid,
      delivered_at: wsClientsByUser.has(rid) ? timestamp : null,
      read_at: null,
    }));

    const message: Message = {
      id: msgId,
      conversation_id: conv.id,
      sender_id: viewerId,
      type: msgType,
      content,
      media_url: body.media_url ?? null,
      media_type: body.media_type ?? null,
      media_size: body.media_size ?? null,
      voice_duration: body.voice_duration ?? null,
      reply_to_id: body.reply_to_id ?? null,
      is_deleted_for_all: false,
      deleted_for_sender: false,
      created_at: timestamp,
      updated_at: timestamp,
      statuses,
    };

    const list = messagesByConversation.get(conv.id) ?? [];
    list.push(message);
    messagesByConversation.set(conv.id, list);
    conv.updated_at = timestamp;

    const hydrated = hydrateMessage(message, viewerId, list);
    broadcastToUsers(conv.memberIds, {
      event: 'message:new',
      conversationId: conv.id,
      message: hydrated,
    });

    res.status(201).json({ message: hydrated });
  });

  app.post('/api/conversations/:id/read', requireAuth, (req: AuthedRequest, res) => {
    const viewerId = req.userId!;
    const conv = conversations.get(String(req.params.id));
    if (!conv || !conv.memberIds.includes(viewerId)) {
      res.status(404).json({ error: 'Conversation not found' });
      return;
    }
    const list = messagesByConversation.get(conv.id) ?? [];
    const readTimestamp = nowIso();
    const updatedIds: string[] = [];

    for (const msg of list) {
      if (msg.sender_id === viewerId || msg.type === 'system') continue;
      if (!msg.statuses) msg.statuses = [];
      let st = msg.statuses.find((s) => s.recipient_id === viewerId);
      if (!st) {
        st = {
          id: `st-${randomUUID()}`,
          message_id: msg.id,
          recipient_id: viewerId,
          delivered_at: readTimestamp,
          read_at: readTimestamp,
        };
        msg.statuses.push(st);
        updatedIds.push(msg.id);
      } else if (!st.read_at) {
        st.delivered_at = st.delivered_at ?? readTimestamp;
        st.read_at = readTimestamp;
        updatedIds.push(msg.id);
      }
    }

    if (updatedIds.length > 0) {
      broadcastToUsers(conv.memberIds, {
        event: 'message:read',
        conversationId: conv.id,
        readerId: viewerId,
        messageIds: updatedIds,
        read_at: readTimestamp,
      });
    }

    res.json({ ok: true, updatedCount: updatedIds.length });
  });

  app.post('/api/conversations/:id/mute', requireAuth, (req: AuthedRequest, res) => {
    const viewerId = req.userId!;
    const conv = conversations.get(String(req.params.id));
    if (!conv || !conv.memberIds.includes(viewerId)) {
      res.status(404).json({ error: 'Conversation not found' });
      return;
    }
    const { muted } = req.body as { muted?: boolean };
    if (muted) conv.mutedBy.add(viewerId);
    else conv.mutedBy.delete(viewerId);
    res.json({ ok: true, is_muted: conv.mutedBy.has(viewerId) });
  });

  app.post('/api/conversations/:id/clear', requireAuth, (req: AuthedRequest, res) => {
    const viewerId = req.userId!;
    const conv = conversations.get(String(req.params.id));
    if (!conv || !conv.memberIds.includes(viewerId)) {
      res.status(404).json({ error: 'Conversation not found' });
      return;
    }
    conv.clearedBeforeBy.set(viewerId, Date.now());
    res.json({ ok: true });
  });

  app.patch('/api/messages/:id/delete', requireAuth, (req: AuthedRequest, res) => {
    const viewerId = req.userId!;
    const msgId = String(req.params.id);
    const { scope } = req.body as { scope?: 'me' | 'everyone' };

    for (const [convId, list] of messagesByConversation.entries()) {
      const msg = list.find((m) => m.id === msgId);
      if (!msg) continue;
      const conv = conversations.get(convId);
      if (!conv || !conv.memberIds.includes(viewerId)) {
        res.status(403).json({ error: 'Not allowed' });
        return;
      }

      if (scope === 'everyone') {
        if (msg.sender_id !== viewerId) {
          res.status(403).json({ error: 'Only the sender can delete for everyone' });
          return;
        }
        if (!canDeleteForEveryone(msg.created_at)) {
          res.status(400).json({ error: 'Delete for everyone is only available within 7 minutes' });
          return;
        }
        msg.is_deleted_for_all = true;
        msg.content = null;
        msg.media_url = null;
        msg.updated_at = nowIso();
        broadcastToUsers(conv.memberIds, {
          event: 'message:updated',
          conversationId: convId,
          message: hydrateMessage(msg, viewerId, list),
        });
        res.json({ ok: true, message: hydrateMessage(msg, viewerId, list) });
        return;
      }

      if (msg.sender_id === viewerId) {
        msg.deleted_for_sender = true;
      }
      const set = deletedForUser.get(viewerId) ?? new Set<string>();
      set.add(msgId);
      deletedForUser.set(viewerId, set);
      res.json({ ok: true });
      return;
    }

    res.status(404).json({ error: 'Message not found' });
  });

  app.patch('/api/messages/:id/star', requireAuth, (req: AuthedRequest, res) => {
    const viewerId = req.userId!;
    const msgId = String(req.params.id);
    const set = starredByUser.get(viewerId) ?? new Set<string>();
    const next = !set.has(msgId);
    if (next) set.add(msgId);
    else set.delete(msgId);
    starredByUser.set(viewerId, set);
    for (const list of messagesByConversation.values()) {
      const m = list.find((item) => item.id === msgId);
      if (m) {
        m.is_starred = next;
        break;
      }
    }
    res.json({ ok: true, starred: next });
  });

  app.patch('/api/messages/:id/react', requireAuth, (req: AuthedRequest, res) => {
    const viewerId = req.userId!;
    const msgId = String(req.params.id);
    const { emoji } = req.body as { emoji?: string };
    const cleanEmoji = typeof emoji === 'string' ? emoji.trim().slice(0, 12) : '';
    if (!cleanEmoji) {
      res.status(400).json({ error: 'Emoji reaction is required' });
      return;
    }

    for (const [convId, list] of messagesByConversation.entries()) {
      const msg = list.find((item) => item.id === msgId);
      if (!msg) continue;
      const conv = conversations.get(convId);
      if (!conv || !conv.memberIds.includes(viewerId)) {
        res.status(403).json({ error: 'Not allowed' });
        return;
      }
      msg.reactions = toggleReactionMap(msg.reactions, cleanEmoji, viewerId);
      msg.updated_at = nowIso();
      const hydrated = hydrateMessage(msg, viewerId, list);
      broadcastToUsers(conv.memberIds, {
        event: 'message:updated',
        conversationId: convId,
        message: hydrated,
      });
      res.json({ ok: true, message: hydrated });
      return;
    }
    res.status(404).json({ error: 'Message not found' });
  });

  app.post('/api/messages/:id/forward', requireAuth, (req: AuthedRequest, res) => {
    const viewerId = req.userId!;
    const msgId = String(req.params.id);
    const { targetConversationId } = req.body as { targetConversationId?: string };
    const targetConv = targetConversationId ? conversations.get(targetConversationId) : undefined;
    if (!targetConv || !targetConv.memberIds.includes(viewerId)) {
      res.status(404).json({ error: 'Target conversation not found' });
      return;
    }

    let sourceMsg: Message | undefined;
    for (const [convId, list] of messagesByConversation.entries()) {
      const found = list.find((m) => m.id === msgId);
      if (found) {
        const srcConv = conversations.get(convId);
        if (srcConv && srcConv.memberIds.includes(viewerId)) {
          sourceMsg = found;
        }
        break;
      }
    }

    if (!sourceMsg || sourceMsg.is_deleted_for_all) {
      res.status(404).json({ error: 'Source message not found' });
      return;
    }

    const newMsgId = `msg-${randomUUID()}`;
    const timestamp = nowIso();
    const recipients = targetConv.memberIds.filter((id) => id !== viewerId);
    const statuses: MessageStatusRow[] = recipients.map((rid) => ({
      id: `st-${randomUUID()}`,
      message_id: newMsgId,
      recipient_id: rid,
      delivered_at: wsClientsByUser.has(rid) ? timestamp : null,
      read_at: null,
    }));

    const forwarded: Message = {
      id: newMsgId,
      conversation_id: targetConv.id,
      sender_id: viewerId,
      type: sourceMsg.type,
      content: sourceMsg.content,
      media_url: sourceMsg.media_url,
      media_type: sourceMsg.media_type,
      media_size: sourceMsg.media_size,
      voice_duration: sourceMsg.voice_duration,
      reply_to_id: null,
      is_deleted_for_all: false,
      deleted_for_sender: false,
      created_at: timestamp,
      updated_at: timestamp,
      statuses,
    };

    const targetList = messagesByConversation.get(targetConv.id) ?? [];
    targetList.push(forwarded);
    messagesByConversation.set(targetConv.id, targetList);
    targetConv.updated_at = timestamp;

    const hydrated = hydrateMessage(forwarded, viewerId, targetList);
    broadcastToUsers(targetConv.memberIds, {
      event: 'message:new',
      conversationId: targetConv.id,
      message: hydrated,
    });

    res.status(201).json({ message: hydrated });
  });

  app.get('/api/messages/starred', requireAuth, (req: AuthedRequest, res) => {
    const viewerId = req.userId!;
    const set = starredByUser.get(viewerId) ?? new Set<string>();
    const deletedSet = deletedForUser.get(viewerId);
    const items: Array<{
      message: Message;
      conversationId: string;
      conversationTitle: string;
      conversationType: 'direct' | 'group';
    }> = [];

    for (const conv of conversations.values()) {
      if (!conv.memberIds.includes(viewerId)) continue;
      const summary = buildConversationSummary(conv, viewerId);
      const list = messagesByConversation.get(conv.id) ?? [];
      for (const msg of list) {
        if (msg.is_deleted_for_all) continue;
        if (msg.deleted_for_sender && msg.sender_id === viewerId) continue;
        if (deletedSet?.has(msg.id)) continue;
        if (set.has(msg.id) || msg.is_starred) {
          items.push({
            message: hydrateMessage(msg, viewerId, list),
            conversationId: conv.id,
            conversationTitle: summary.title,
            conversationType: conv.type,
          });
        }
      }
    }
    items.sort((a, b) => Date.parse(b.message.created_at) - Date.parse(a.message.created_at));
    res.json({ items });
  });

  // Group routes
  app.post('/api/groups', requireAuth, (req: AuthedRequest, res) => {
    const viewerId = req.userId!;
    const { name, description, avatar_url, memberIds } = req.body as {
      name?: string;
      description?: string;
      avatar_url?: string | null;
      memberIds?: string[];
    };
    const cleanName = typeof name === 'string' ? name.trim() : '';
    if (!cleanName) {
      res.status(400).json({ error: 'Group name is required' });
      return;
    }
    const uniqueIds = Array.from(new Set([viewerId, ...(Array.isArray(memberIds) ? memberIds : [])])).filter(
      (id) => profiles.has(id)
    );
    if (uniqueIds.length < 2) {
      res.status(400).json({ error: 'Select at least one group member' });
      return;
    }
    if (uniqueIds.length > MAX_GROUP_MEMBERS) {
      res.status(400).json({ error: 'Maximum 256 members allowed' });
      return;
    }

    const groupId = `group-${randomUUID()}`;
    const convId = `conv-${randomUUID()}`;
    const timestamp = nowIso();
    const creator = profiles.get(viewerId)!;

    const grp: GroupRow = {
      id: groupId,
      name: cleanName.slice(0, 50),
      avatar_url: avatar_url ?? null,
      description: typeof description === 'string' ? description.trim() : null,
      invite_token: `${groupId}-${randomBytes(6).toString('hex')}`,
      created_by: viewerId,
      created_at: timestamp,
      updated_at: timestamp,
    };
    groups.set(groupId, grp);

    const members: GroupMemberDetail[] = uniqueIds.map((uid) => ({
      id: `gm-${randomUUID()}`,
      group_id: groupId,
      user_id: uid,
      is_admin: uid === viewerId,
      joined_at: timestamp,
      invited_by: viewerId,
      profile: profiles.get(uid)!,
    }));
    groupMembers.set(groupId, members);

    const conv: InternalConversation = {
      id: convId,
      type: 'group',
      group_id: groupId,
      memberIds: uniqueIds,
      mutedBy: new Set(),
      clearedBeforeBy: new Map(),
      created_at: timestamp,
      updated_at: timestamp,
    };
    conversations.set(convId, conv);

    const sysMsg: Message = {
      id: `msg-${randomUUID()}`,
      conversation_id: convId,
      sender_id: viewerId,
      type: 'system',
      content: `${creator.full_name} created group "${grp.name}"`,
      media_url: null,
      media_type: null,
      media_size: null,
      voice_duration: null,
      reply_to_id: null,
      is_deleted_for_all: false,
      deleted_for_sender: false,
      created_at: timestamp,
      updated_at: timestamp,
      statuses: [],
    };
    messagesByConversation.set(convId, [sysMsg]);

    broadcastToUsers(uniqueIds, { event: 'group:updated', groupId, conversationId: convId });
    res.status(201).json({
      group: { ...grp, conversation_id: convId, members } satisfies GroupDetail,
      conversation: buildConversationSummary(conv, viewerId),
    });
  });

  app.get('/api/groups/invite/:token', (req, res) => {
    const token = String(req.params.token);
    let matchedGroup: GroupRow | undefined;
    for (const g of groups.values()) {
      if (g.invite_token === token || `${g.id}-${g.invite_token}` === token || g.id === token) {
        matchedGroup = g;
        break;
      }
    }
    if (!matchedGroup) {
      res.status(404).json({ error: 'Invite link is invalid or expired' });
      return;
    }
    const members = groupMembers.get(matchedGroup.id) ?? [];
    let conversationId = '';
    for (const c of conversations.values()) {
      if (c.group_id === matchedGroup.id) {
        conversationId = c.id;
        break;
      }
    }
    res.json({
      group: {
        id: matchedGroup.id,
        name: matchedGroup.name,
        avatar_url: matchedGroup.avatar_url,
        description: matchedGroup.description,
        memberCount: members.length,
        conversation_id: conversationId,
        invite_token: matchedGroup.invite_token,
      },
    });
  });

  app.post('/api/groups/invite/:token/join', requireAuth, (req: AuthedRequest, res) => {
    const viewerId = req.userId!;
    const token = String(req.params.token);
    let matchedGroup: GroupRow | undefined;
    for (const g of groups.values()) {
      if (g.invite_token === token || `${g.id}-${g.invite_token}` === token || g.id === token) {
        matchedGroup = g;
        break;
      }
    }
    if (!matchedGroup) {
      res.status(404).json({ error: 'Invite link is invalid or expired' });
      return;
    }
    const members = groupMembers.get(matchedGroup.id) ?? [];
    let conv: InternalConversation | undefined;
    for (const c of conversations.values()) {
      if (c.group_id === matchedGroup.id) {
        conv = c;
        break;
      }
    }
    if (!conv) {
      res.status(404).json({ error: 'Group conversation not found' });
      return;
    }
    if (!members.some((m) => m.user_id === viewerId)) {
      if (members.length >= MAX_GROUP_MEMBERS) {
        res.status(400).json({ error: 'Maximum 256 members allowed' });
        return;
      }
      const p = profiles.get(viewerId);
      if (!p) {
        res.status(404).json({ error: 'User profile not found' });
        return;
      }
      const timestamp = nowIso();
      members.push({
        id: `gm-${randomUUID()}`,
        group_id: matchedGroup.id,
        user_id: viewerId,
        is_admin: false,
        joined_at: timestamp,
        invited_by: matchedGroup.created_by,
        profile: p,
      });
      groupMembers.set(matchedGroup.id, members);
      conv.memberIds = members.map((m) => m.user_id);
      conv.updated_at = timestamp;
      const list = messagesByConversation.get(conv.id) ?? [];
      list.push({
        id: `msg-${randomUUID()}`,
        conversation_id: conv.id,
        sender_id: viewerId,
        type: 'system',
        content: `${p.full_name} joined via invite link`,
        media_url: null,
        media_type: null,
        media_size: null,
        voice_duration: null,
        reply_to_id: null,
        is_deleted_for_all: false,
        deleted_for_sender: false,
        created_at: timestamp,
        updated_at: timestamp,
        statuses: [],
      });
      messagesByConversation.set(conv.id, list);
      broadcastToUsers(conv.memberIds, {
        event: 'group:updated',
        groupId: matchedGroup.id,
        conversationId: conv.id,
      });
    }
    res.json({ conversationId: conv.id, groupId: matchedGroup.id });
  });

  app.post('/api/groups/:id/invite-token', requireAuth, (req: AuthedRequest, res) => {
    const viewerId = req.userId!;
    const groupId = String(req.params.id);
    const grp = groups.get(groupId);
    const members = groupMembers.get(groupId) ?? [];
    if (!grp || !members.some((m) => m.user_id === viewerId)) {
      res.status(403).json({ error: 'Not a member of this group' });
      return;
    }
    if (!grp.invite_token) {
      grp.invite_token = `${grp.id}-${randomBytes(6).toString('hex')}`;
    }
    res.json({ invite_token: grp.invite_token });
  });

  app.get('/api/groups/:id', requireAuth, (req: AuthedRequest, res) => {
    const viewerId = req.userId!;
    const param = String(req.params.id);
    // Support lookup by groupId OR conversationId
    let grp = groups.get(param);
    let conv: InternalConversation | undefined;
    for (const c of conversations.values()) {
      if (c.id === param && c.group_id) {
        grp = groups.get(c.group_id);
        conv = c;
        break;
      }
      if (c.group_id === param) {
        conv = c;
      }
    }
    if (!grp || !conv || !conv.memberIds.includes(viewerId)) {
      res.status(404).json({ error: 'Group not found' });
      return;
    }
    const members = groupMembers.get(grp.id) ?? [];
    const detail: GroupDetail = {
      ...grp,
      conversation_id: conv.id,
      members,
    };
    res.json({ group: detail });
  });

  app.patch('/api/groups/:id', requireAuth, (req: AuthedRequest, res) => {
    const viewerId = req.userId!;
    const groupId = String(req.params.id);
    const grp = groups.get(groupId);
    const members = groupMembers.get(groupId) ?? [];
    const me = members.find((m) => m.user_id === viewerId);
    if (!grp || !me || !me.is_admin) {
      res.status(403).json({ error: 'Only group admins can update group details' });
      return;
    }
    const { name, description, avatar_url } = req.body as Partial<GroupRow>;
    if (typeof name === 'string' && name.trim()) grp.name = name.trim().slice(0, 50);
    if (typeof description === 'string') grp.description = description.trim();
    if (avatar_url === null || typeof avatar_url === 'string') grp.avatar_url = avatar_url;
    grp.updated_at = nowIso();

    for (const conv of conversations.values()) {
      if (conv.group_id === groupId) {
        conv.updated_at = grp.updated_at;
        broadcastToUsers(conv.memberIds, { event: 'group:updated', groupId, conversationId: conv.id });
      }
    }
    res.json({ group: grp });
  });

  app.post('/api/groups/:id/members', requireAuth, (req: AuthedRequest, res) => {
    const viewerId = req.userId!;
    const groupId = String(req.params.id);
    const grp = groups.get(groupId);
    const members = groupMembers.get(groupId) ?? [];
    const me = members.find((m) => m.user_id === viewerId);
    if (!grp || !me || !me.is_admin) {
      res.status(403).json({ error: 'Only group admins can add members' });
      return;
    }
    const { userIds } = req.body as { userIds?: string[] };
    const toAdd = (Array.isArray(userIds) ? userIds : []).filter(
      (uid) => profiles.has(uid) && !members.some((m) => m.user_id === uid)
    );
    if (members.length + toAdd.length > MAX_GROUP_MEMBERS) {
      res.status(400).json({ error: 'Maximum 256 members allowed' });
      return;
    }
    const timestamp = nowIso();
    for (const uid of toAdd) {
      members.push({
        id: `gm-${randomUUID()}`,
        group_id: groupId,
        user_id: uid,
        is_admin: false,
        joined_at: timestamp,
        invited_by: viewerId,
        profile: profiles.get(uid)!,
      });
    }
    groupMembers.set(groupId, members);

    for (const conv of conversations.values()) {
      if (conv.group_id === groupId) {
        conv.memberIds = members.map((m) => m.user_id);
        const list = messagesByConversation.get(conv.id) ?? [];
        for (const uid of toAdd) {
          const p = profiles.get(uid)!;
          list.push({
            id: `msg-${randomUUID()}`,
            conversation_id: conv.id,
            sender_id: viewerId,
            type: 'system',
            content: `${p.full_name} joined the group`,
            media_url: null,
            media_type: null,
            media_size: null,
            voice_duration: null,
            reply_to_id: null,
            is_deleted_for_all: false,
            deleted_for_sender: false,
            created_at: timestamp,
            updated_at: timestamp,
            statuses: [],
          });
        }
        messagesByConversation.set(conv.id, list);
        broadcastToUsers(conv.memberIds, { event: 'group:updated', groupId, conversationId: conv.id });
      }
    }
    res.json({ members });
  });

  app.patch('/api/groups/:id/members/:userId', requireAuth, (req: AuthedRequest, res) => {
    const viewerId = req.userId!;
    const groupId = String(req.params.id);
    const targetUserId = String(req.params.userId);
    const members = groupMembers.get(groupId) ?? [];
    const me = members.find((m) => m.user_id === viewerId);
    if (!me || !me.is_admin) {
      res.status(403).json({ error: 'Only admins can update member roles' });
      return;
    }
    const target = members.find((m) => m.user_id === targetUserId);
    if (!target) {
      res.status(404).json({ error: 'Member not found' });
      return;
    }
    const { is_admin } = req.body as { is_admin?: boolean };
    if (typeof is_admin === 'boolean') target.is_admin = is_admin;
    res.json({ member: target });
  });

  app.delete('/api/groups/:id/members/:userId', requireAuth, (req: AuthedRequest, res) => {
    const viewerId = req.userId!;
    const groupId = String(req.params.id);
    const targetUserId = String(req.params.userId);
    const members = groupMembers.get(groupId) ?? [];
    const me = members.find((m) => m.user_id === viewerId);
    if (!me || (!me.is_admin && viewerId !== targetUserId)) {
      res.status(403).json({ error: 'Not allowed to remove member' });
      return;
    }

    const removed = members.find((m) => m.user_id === targetUserId);
    const remaining = members.filter((m) => m.user_id !== targetUserId);
    if (remaining.length > 0 && !remaining.some((m) => m.is_admin)) {
      remaining[0].is_admin = true;
    }
    groupMembers.set(groupId, remaining);

    for (const conv of conversations.values()) {
      if (conv.group_id === groupId) {
        conv.memberIds = remaining.map((m) => m.user_id);
        if (removed) {
          const list = messagesByConversation.get(conv.id) ?? [];
          list.push({
            id: `msg-${randomUUID()}`,
            conversation_id: conv.id,
            sender_id: viewerId,
            type: 'system',
            content:
              viewerId === targetUserId
                ? `${removed.profile.full_name} left the group`
                : `${removed.profile.full_name} was removed`,
            media_url: null,
            media_type: null,
            media_size: null,
            voice_duration: null,
            reply_to_id: null,
            is_deleted_for_all: false,
            deleted_for_sender: false,
            created_at: nowIso(),
            updated_at: nowIso(),
            statuses: [],
          });
          messagesByConversation.set(conv.id, list);
        }
        broadcastToUsers(conv.memberIds, { event: 'group:updated', groupId, conversationId: conv.id });
      }
    }
    res.json({ ok: true });
  });

  // Blocked users
  app.get('/api/blocked', requireAuth, (req: AuthedRequest, res) => {
    const viewerId = req.userId!;
    const blockedIds: string[] = [];
    for (const pair of blockedPairs) {
      const [blocker, blocked] = pair.split(':');
      if (blocker === viewerId) blockedIds.push(blocked);
    }
    const list = blockedIds.map((id) => profiles.get(id)).filter((p): p is Profile => Boolean(p));
    res.json({ blocked: list });
  });

  app.post('/api/blocked/:userId', requireAuth, (req: AuthedRequest, res) => {
    const viewerId = req.userId!;
    const targetId = String(req.params.userId);
    if (!profiles.has(targetId) || targetId === viewerId) {
      res.status(400).json({ error: 'Invalid user' });
      return;
    }
    blockedPairs.add(`${viewerId}:${targetId}`);
    res.json({ ok: true });
  });

  app.delete('/api/blocked/:userId', requireAuth, (req: AuthedRequest, res) => {
    const viewerId = req.userId!;
    const targetId = String(req.params.userId);
    blockedPairs.delete(`${viewerId}:${targetId}`);
    res.json({ ok: true });
  });

  // Media upload & retrieval (for preview mode before Supabase Storage)
  app.post('/api/upload', requireAuth, (req: AuthedRequest, res) => {
    const { dataUrl, fileName, mimeType } = req.body as {
      dataUrl?: string;
      fileName?: string;
      mimeType?: string;
    };
    if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:')) {
      res.status(400).json({ error: 'Invalid file payload' });
      return;
    }
    const commaIdx = dataUrl.indexOf(',');
    if (commaIdx === -1) {
      res.status(400).json({ error: 'Malformed data URL' });
      return;
    }
    const meta = dataUrl.slice(5, commaIdx);
    const detectedMime = mimeType || meta.split(';')[0] || 'application/octet-stream';
    const base64 = dataUrl.slice(commaIdx + 1);
    const buffer = Buffer.from(base64, 'base64');

    if (buffer.length > 25 * 1024 * 1024) {
      res.status(413).json({ error: 'File exceeds 25MB limit' });
      return;
    }

    const id = randomUUID();
    uploadedAssets.set(id, {
      id,
      mimeType: detectedMime,
      buffer,
      fileName: typeof fileName === 'string' ? fileName : `file-${id}`,
    });
    res.status(201).json({ url: `/api/media/${id}`, size: buffer.length, mimeType: detectedMime });
  });

  app.get('/api/media/:id', (req, res) => {
    const asset = uploadedAssets.get(String(req.params.id));
    if (!asset) {
      res.status(404).send('Not found');
      return;
    }
    res.setHeader('Content-Type', asset.mimeType);
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(asset.buffer);
  });

  // Server-side Gemini High-Thinking Endpoint (gemini-4-carbon + ThinkingLevel.HIGH)
  app.post('/api/ai/think', requireAuth, async (req: AuthedRequest, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured. Add a billing-enabled key in Settings > Secrets to enable Deep Thread Insights.',
      });
      return;
    }

    const { prompt, messagesContext, language } = req.body as {
      prompt?: string;
      messagesContext?: Array<{ sender: string; content: string; time: string }>;
      language?: LanguageCode;
    };

    if (typeof prompt !== 'string' || !prompt.trim()) {
      res.status(400).json({ error: 'Prompt is required' });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const threadText = (Array.isArray(messagesContext) ? messagesContext : [])
        .slice(-30)
        .map((m) => `[${m.time}] ${m.sender}: ${m.content}`)
        .join('\n');

      const langInstruction =
        language === 'ur'
          ? 'Respond clearly in natural Urdu (Nastaliq-friendly phrasing) unless asked otherwise.'
          : 'Respond clearly and concisely in English unless the user asks for Urdu or another language.';

      const response = await ai.models.generateContent({
        model: 'gemini-4-carbon',
        contents: `Conversation transcript:\n${threadText || '(Empty conversation)'}\n\nUser request:\n${prompt.trim()}`,
        config: {
          systemInstruction: `You are a thoughtful messaging assistant inside CHATS APP. Help the user summarize complex threads, translate between English and Urdu with cultural nuance, or draft clear replies. ${langInstruction}`,
          thinkingConfig: {
            thinkingLevel: ThinkingLevel.HIGH,
          },
        },
      });

      res.json({ answer: response.text ?? '' });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Gemini request failed';
      const status =
        message.includes('429') || message.includes('RESOURCE_EXHAUSTED')
          ? 429
          : message.includes('403') || message.includes('PERMISSION_DENIED')
            ? 403
            : 500;
      res.status(status).json({ error: message });
    }
  });

  const httpServer = createServer(app);

  // Vite middleware or static dist
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      plugins: hmrDisabled
        ? [
            {
              name: 'disable-hmr-client-ws',
              enforce: 'post',
              transform(code, id) {
                if (id.includes('@vite/client') || id.includes('vite/dist/client/client.mjs')) {
                  return code
                    .replace(
                      'transport.connect(createHMRHandler(handleMessage));',
                      '/* HMR disabled via DISABLE_HMR=true */'
                    )
                    .replace(
                      'else throw new SendBeforeConnectError("send was called before connect");',
                      'else return;'
                    )
                    .replace(
                      'else throw new SendBeforeConnectError("invoke was called before connect");',
                      'else return;'
                    );
                }
                return null;
              },
            },
          ]
        : [],
      server: {
        middlewareMode: true,
        hmr: hmrDisabled ? false : true,
        ws: hmrDisabled ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const wss = new WebSocketServer({ noServer: true });

  httpServer.on('upgrade', (req, socket, head) => {
    const reqUrl = new URL(req.url ?? '/', 'http://localhost');
    if (reqUrl.pathname === '/ws') {
      wss.handleUpgrade(req, socket, head, (ws) => {
        wss.emit('connection', ws, req);
      });
    }
  });

  wss.on('connection', (ws, req) => {
    const reqUrl = new URL(req.url ?? '/', 'http://localhost');
    const token = reqUrl.searchParams.get('token') ?? '';
    const userId = sessions.get(token);

    if (!userId || !profiles.has(userId)) {
      ws.close(1008, 'Unauthorized');
      return;
    }

    const set = wsClientsByUser.get(userId) ?? new Set<WebSocket>();
    set.add(ws);
    wsClientsByUser.set(userId, set);

    const profile = profiles.get(userId)!;
    profile.is_online = true;
    profile.last_seen_at = nowIso();
    broadcastToUsers(Array.from(profiles.keys()), {
      event: 'presence',
      userId,
      is_online: true,
      last_seen_at: profile.last_seen_at,
    });

    ws.on('message', (rawData) => {
      try {
        const msg = JSON.parse(rawData.toString()) as {
          event?: string;
          conversationId?: string;
          isTyping?: boolean;
          targetUserId?: string;
          signal?: Record<string, unknown>;
        };
        if (msg.event === 'typing' && msg.conversationId) {
          const conv = conversations.get(msg.conversationId);
          if (conv && conv.memberIds.includes(userId)) {
            broadcastToUsers(
              conv.memberIds.filter((id) => id !== userId),
              {
                event: 'typing',
                conversationId: conv.id,
                userId,
                userName: profile.full_name,
                isTyping: Boolean(msg.isTyping),
              }
            );
          }
        } else if (msg.event === 'call:signal' && msg.targetUserId && msg.signal) {
          broadcastToUsers([msg.targetUserId], {
            event: 'call:signal',
            fromUserId: userId,
            fromName: profile.full_name,
            fromAvatar: profile.avatar_url,
            signal: msg.signal,
          });
        }
      } catch {
        // Ignore malformed ws frames
      }
    });

    ws.on('close', () => {
      const userSockets = wsClientsByUser.get(userId);
      if (userSockets) {
        userSockets.delete(ws);
        if (userSockets.size === 0) {
          wsClientsByUser.delete(userId);
          profile.is_online = false;
          profile.last_seen_at = nowIso();
          broadcastToUsers(Array.from(profiles.keys()), {
            event: 'presence',
            userId,
            is_online: false,
            last_seen_at: profile.last_seen_at,
          });
        }
      }
    });
  });

  const port = Number(process.env.PORT) || 3000;
  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`CHATS APP server running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
