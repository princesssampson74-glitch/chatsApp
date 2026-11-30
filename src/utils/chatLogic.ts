import type {
  ChatFilterTab,
  ConversationSummary,
  LanguageCode,
  LocationPayload,
  MessageStatusRow,
  Profile,
  TickState,
  VisibilityScope,
} from '../types/chat.ts';

export const DELETE_FOR_EVERYONE_WINDOW_MS = 7 * 60 * 1000;
export const MAX_GROUP_MEMBERS = 256;

export function canDeleteForEveryone(createdAtIso: string, nowMs: number = Date.now()): boolean {
  const createdMs = Date.parse(createdAtIso);
  if (Number.isNaN(createdMs)) return false;
  return nowMs - createdMs >= 0 && nowMs - createdMs <= DELETE_FOR_EVERYONE_WINDOW_MS;
}

export function computeMessageTickState(
  statuses: Pick<MessageStatusRow, 'recipient_id' | 'delivered_at' | 'read_at'>[] | undefined,
  senderId: string,
  currentUserId: string,
  senderReadReceiptsEnabled: boolean,
  recipientReadReceiptsEnabled: boolean = true
): TickState | null {
  if (senderId !== currentUserId) return null;
  if (!statuses || statuses.length === 0) return 'sent';

  const allRead = statuses.every((s) => Boolean(s.read_at));
  if (allRead && senderReadReceiptsEnabled && recipientReadReceiptsEnabled) {
    return 'read';
  }

  const anyDelivered = statuses.some((s) => Boolean(s.delivered_at) || Boolean(s.read_at));
  return anyDelivered ? 'delivered' : 'sent';
}

export function canViewVisibility(
  visibility: VisibilityScope | 'everyone' | 'contacts',
  isContact: boolean,
  isSelf: boolean = false
): boolean {
  if (isSelf) return true;
  if (visibility === 'everyone') return true;
  if (visibility === 'contacts') return isContact;
  return false;
}

export interface PasswordStrengthResult {
  score: 0 | 1 | 2 | 3 | 4;
  labelKey: 'weak' | 'fair' | 'good' | 'strong';
}

export function getPasswordStrength(password: string): PasswordStrengthResult {
  if (!password) return { score: 0, labelKey: 'weak' };
  let score = 0;
  if (password.length >= 6) score += 1;
  if (password.length >= 10) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password) && /[^A-Za-z0-9]/.test(password)) score += 1;

  const clamped = Math.min(4, Math.max(1, score)) as 1 | 2 | 3 | 4;
  const labelMap: Record<1 | 2 | 3 | 4, PasswordStrengthResult['labelKey']> = {
    1: 'weak',
    2: 'fair',
    3: 'good',
    4: 'strong',
  };
  return { score: clamped, labelKey: labelMap[clamped] };
}

export function isValidPhone(countryCode: string, localNumber: string): boolean {
  const digits = `${countryCode}${localNumber}`.replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 15;
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function filterConversations(
  conversations: ConversationSummary[],
  tab: ChatFilterTab,
  searchQuery: string
): ConversationSummary[] {
  const q = searchQuery.trim().toLowerCase();
  return conversations
    .filter((conv) => {
      if (tab === 'unread' && conv.unread_count <= 0) return false;
      if (tab === 'groups' && conv.type !== 'group') return false;
      if (!q) return true;
      const titleMatch = conv.title.toLowerCase().includes(q);
      const previewMatch = (conv.last_message?.content ?? '').toLowerCase().includes(q);
      return titleMatch || previewMatch;
    })
    .sort((a, b) => Date.parse(b.updated_at) - Date.parse(a.updated_at));
}

export interface ContactLetterSection {
  letter: string;
  contacts: Profile[];
}

export function groupContactsByLetter(contacts: Profile[]): ContactLetterSection[] {
  const sorted = [...contacts].sort((a, b) => a.full_name.localeCompare(b.full_name));
  const map = new Map<string, Profile[]>();
  for (const contact of sorted) {
    const first = (contact.full_name.trim().charAt(0) || '#').toUpperCase();
    const letter = /[A-Z]/.test(first) ? first : '#';
    const existing = map.get(letter) ?? [];
    existing.push(contact);
    map.set(letter, existing);
  }
  return Array.from(map.entries()).map(([letter, list]) => ({ letter, contacts: list }));
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function formatTimeShort(iso: string, lang: LanguageCode = 'en'): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString(lang === 'ur' ? 'ur-PK' : 'en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatDateChip(
  iso: string,
  lang: LanguageCode = 'en',
  now: Date = new Date()
): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfDate = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const diffDays = Math.round((startOfToday - startOfDate) / (24 * 60 * 60 * 1000));

  if (diffDays === 0) return lang === 'ur' ? 'آج' : 'Today';
  if (diffDays === 1) return lang === 'ur' ? 'کل' : 'Yesterday';
  return date.toLocaleDateString(lang === 'ur' ? 'ur-PK' : 'en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatLastSeen(
  isOnline: boolean,
  lastSeenAt: string | null,
  lang: LanguageCode = 'en',
  now: Date = new Date()
): string {
  if (isOnline) return lang === 'ur' ? 'آن لائن' : 'online';
  if (!lastSeenAt) return lang === 'ur' ? 'آف لائن' : 'offline';
  const date = new Date(lastSeenAt);
  if (Number.isNaN(date.getTime())) return '';
  const diffMin = Math.max(1, Math.floor((now.getTime() - date.getTime()) / 60000));
  if (diffMin < 60) {
    return lang === 'ur'
      ? `آخری بار ${diffMin} منٹ پہلے دیکھا گیا`
      : `last seen ${diffMin} min ago`;
  }
  const timeStr = formatTimeShort(lastSeenAt, lang);
  const chip = formatDateChip(lastSeenAt, lang, now);
  return lang === 'ur' ? `آخری بار ${chip} ${timeStr}` : `last seen ${chip.toLowerCase()} at ${timeStr}`;
}

export function formatDurationSeconds(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function buildGoogleMapsUrl(payload: LocationPayload): string {
  if (payload.url && /^https?:\/\//i.test(payload.url.trim())) {
    return payload.url.trim();
  }
  if (
    typeof payload.lat === 'number' &&
    typeof payload.lng === 'number' &&
    Number.isFinite(payload.lat) &&
    Number.isFinite(payload.lng) &&
    (payload.lat !== 0 || payload.lng !== 0)
  ) {
    return `https://maps.google.com/?q=${payload.lat},${payload.lng}`;
  }
  const cleanName = payload.name.trim();
  if (cleanName && cleanName !== 'Shared Location' && cleanName !== 'Google Maps Location') {
    return `https://maps.google.com/?q=${encodeURIComponent(cleanName)}`;
  }
  return 'https://maps.google.com/';
}

export function formatLocationContent(payload: LocationPayload): string {
  const hasCoords =
    typeof payload.lat === 'number' &&
    typeof payload.lng === 'number' &&
    Number.isFinite(payload.lat) &&
    Number.isFinite(payload.lng);
  const normalized: LocationPayload = {
    ...(hasCoords ? { lat: Number(payload.lat!.toFixed(6)), lng: Number(payload.lng!.toFixed(6)) } : {}),
    name: payload.name.trim() || 'Google Maps Location',
    address: payload.address?.trim() || '',
    url: buildGoogleMapsUrl(payload),
  };
  return JSON.stringify(normalized);
}

export function parseLocationContent(content: string | null): LocationPayload | null {
  if (!content) return null;
  const trimmed = content.trim();
  if (/^https?:\/\/(www\.)?(maps\.google\.com|google\.com\/maps|maps\.app\.goo\.gl|goo\.gl\/maps)/i.test(trimmed)) {
    return {
      name: 'Google Maps Location',
      url: trimmed,
    };
  }
  try {
    const parsed = JSON.parse(trimmed) as Partial<LocationPayload>;
    const hasCoords =
      typeof parsed.lat === 'number' &&
      typeof parsed.lng === 'number' &&
      Number.isFinite(parsed.lat) &&
      Number.isFinite(parsed.lng);
    const hasUrl = typeof parsed.url === 'string' && /^https?:\/\//i.test(parsed.url.trim());
    if (hasCoords || hasUrl || (typeof parsed.name === 'string' && parsed.name.trim())) {
      return {
        ...(hasCoords ? { lat: parsed.lat, lng: parsed.lng } : {}),
        name: typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name.trim() : 'Google Maps Location',
        address: typeof parsed.address === 'string' ? parsed.address.trim() : '',
        url: hasUrl ? parsed.url!.trim() : undefined,
      };
    }
  } catch {
    return null;
  }
  return null;
}

export function toggleReactionMap(
  current: Record<string, string[]> | undefined,
  emoji: string,
  userId: string
): Record<string, string[]> {
  const next: Record<string, string[]> = {};
  if (current) {
    for (const [k, users] of Object.entries(current)) {
      if (Array.isArray(users) && users.length > 0) {
        next[k] = [...users];
      }
    }
  }
  const existing = next[emoji] ?? [];
  if (existing.includes(userId)) {
    const filtered = existing.filter((id) => id !== userId);
    if (filtered.length === 0) {
      delete next[emoji];
    } else {
      next[emoji] = filtered;
    }
  } else {
    next[emoji] = [...existing, userId];
  }
  return next;
}
