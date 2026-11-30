import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildGoogleMapsUrl,
  canDeleteForEveryone,
  canViewVisibility,
  computeMessageTickState,
  filterConversations,
  formatDateChip,
  formatDurationSeconds,
  formatLocationContent,
  getInitials,
  getPasswordStrength,
  groupContactsByLetter,
  isValidEmail,
  isValidPhone,
  parseLocationContent,
} from './chatLogic';
import type { ConversationSummary, Profile } from '../types/chat';

test('canDeleteForEveryone enforces 7-minute window', () => {
  const now = Date.UTC(2026, 10, 28, 12, 0, 0);
  const within = new Date(now - 6 * 60 * 1000).toISOString();
  const exact = new Date(now - 7 * 60 * 1000).toISOString();
  const expired = new Date(now - 7 * 60 * 1000 - 1000).toISOString();

  assert.equal(canDeleteForEveryone(within, now), true);
  assert.equal(canDeleteForEveryone(exact, now), true);
  assert.equal(canDeleteForEveryone(expired, now), false);
});

test('computeMessageTickState handles sent, delivered, read, and privacy receipts', () => {
  assert.equal(computeMessageTickState([], 'u1', 'u1', true, true), 'sent');
  assert.equal(computeMessageTickState([], 'u2', 'u1', true, true), null);

  assert.equal(
    computeMessageTickState(
      [{ recipient_id: 'u2', delivered_at: '2026-11-28T10:00:00Z', read_at: null }],
      'u1',
      'u1',
      true,
      true
    ),
    'delivered'
  );

  assert.equal(
    computeMessageTickState(
      [{ recipient_id: 'u2', delivered_at: '2026-11-28T10:00:00Z', read_at: '2026-11-28T10:01:00Z' }],
      'u1',
      'u1',
      true,
      true
    ),
    'read'
  );

  // If sender turned off read receipts, blue ticks are downgraded to delivered
  assert.equal(
    computeMessageTickState(
      [{ recipient_id: 'u2', delivered_at: '2026-11-28T10:00:00Z', read_at: '2026-11-28T10:01:00Z' }],
      'u1',
      'u1',
      false,
      true
    ),
    'delivered'
  );
});

test('canViewVisibility respects everyone, contacts, nobody', () => {
  assert.equal(canViewVisibility('everyone', false), true);
  assert.equal(canViewVisibility('contacts', true), true);
  assert.equal(canViewVisibility('contacts', false), false);
  assert.equal(canViewVisibility('nobody', true), false);
  assert.equal(canViewVisibility('nobody', false, true), true);
});

test('validation and password strength helpers', () => {
  assert.equal(isValidPhone('+92', '3001234567'), true);
  assert.equal(isValidPhone('+92', '123'), false);
  assert.equal(isValidEmail('sara@verdant.app'), true);
  assert.equal(isValidEmail('bad-email'), false);
  assert.equal(getPasswordStrength('123').labelKey, 'weak');
  assert.equal(getPasswordStrength('Verdant@2026!').labelKey, 'strong');
});

test('filterConversations sorts by updated_at and filters tabs + search', () => {
  const base: Omit<ConversationSummary, 'id' | 'type' | 'title' | 'unread_count' | 'updated_at'> = {
    group_id: null,
    avatar_url: null,
    other_user: null,
    group: null,
    member_count: 2,
    last_message: null,
    is_muted: false,
  };
  const list: ConversationSummary[] = [
    { ...base, id: '1', type: 'direct', title: 'Ayesha', unread_count: 0, updated_at: '2026-11-28T09:00:00Z' },
    { ...base, id: '2', type: 'group', title: 'Lahore Devs', unread_count: 3, updated_at: '2026-11-28T11:00:00Z' },
    { ...base, id: '3', type: 'direct', title: 'Bilal', unread_count: 1, updated_at: '2026-11-28T10:00:00Z' },
  ];

  assert.deepEqual(
    filterConversations(list, 'all', '').map((c) => c.id),
    ['2', '3', '1']
  );
  assert.deepEqual(
    filterConversations(list, 'unread', '').map((c) => c.id),
    ['2', '3']
  );
  assert.deepEqual(
    filterConversations(list, 'groups', '').map((c) => c.id),
    ['2']
  );
  assert.deepEqual(
    filterConversations(list, 'all', 'bilal').map((c) => c.id),
    ['3']
  );
});

test('groupContactsByLetter, getInitials, formatDateChip, formatDurationSeconds', () => {
  const mkProfile = (id: string, full_name: string): Profile => ({
    id,
    phone: null,
    email: null,
    full_name,
    avatar_url: null,
    about: 'Hi',
    language: 'en',
    theme: 'light',
    last_seen_visibility: 'everyone',
    avatar_visibility: 'everyone',
    about_visibility: 'everyone',
    read_receipts_enabled: true,
    is_online: false,
    last_seen_at: null,
    created_at: '',
    updated_at: '',
  });
  const sections = groupContactsByLetter([mkProfile('1', 'Zainab'), mkProfile('2', 'Ali'), mkProfile('3', 'Ayesha')]);
  assert.equal(sections.length, 2);
  assert.equal(sections[0].letter, 'A');
  assert.equal(sections[0].contacts.length, 2);
  assert.equal(getInitials('Ayesha Khan'), 'AK');
  assert.equal(formatDurationSeconds(65), '1:05');

  const now = new Date(2026, 10, 28, 15, 0);
  assert.equal(formatDateChip(new Date(2026, 10, 28, 10, 0).toISOString(), 'en', now), 'Today');
  assert.equal(formatDateChip(new Date(2026, 10, 27, 10, 0).toISOString(), 'ur', now), 'کل');
});

test('location helpers format, parse, and build Google Maps URLs', () => {
  const formatted = formatLocationContent({
    lat: 31.5204,
    lng: 74.3587,
    name: 'Lahore',
  });
  const parsed = parseLocationContent(formatted);
  assert.ok(parsed);
  assert.equal(parsed?.name, 'Lahore');
  assert.equal(parsed?.lat, 31.5204);
  assert.equal(parsed?.lng, 74.3587);
  assert.equal(buildGoogleMapsUrl(parsed!), 'https://maps.google.com/?q=31.5204,74.3587');

  const directLink = parseLocationContent('https://maps.google.com/');
  assert.ok(directLink);
  assert.equal(buildGoogleMapsUrl(directLink!), 'https://maps.google.com/');
});
