# 05 — Backend Schema (Supabase / PostgreSQL)
**Project:** Chat App (Verdant Messenger)
**Database:** Supabase (PostgreSQL)

> This is a planning document only. The actual database will be created by ChatGPT using the Supabase plugin after GitHub export.

---

## 1. Tables Overview

| Table | Purpose |
|---|---|
| `profiles` | User profile data (extends `auth.users`) |
| `conversations` | 1-to-1 conversation records |
| `conversation_members` | Members of each conversation (1-to-1 and group) |
| `groups` | Group metadata |
| `group_members` | Group membership with admin flag |
| `messages` | All messages (text, media, voice) |
| `message_status` | Delivery/read status per recipient |
| `blocked_users` | Block list |
| `media_files` | Metadata for uploaded files |

---

## 2. Table Definitions

### 2.1 `profiles`

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | PK, FK → `auth.users.id` | Same UUID as Supabase auth user |
| `phone` | `text` | UNIQUE, nullable | From phone OTP auth |
| `email` | `text` | UNIQUE, nullable | From email auth |
| `full_name` | `text` | NOT NULL | Display name |
| `avatar_url` | `text` | nullable | URL in Supabase Storage `avatars` bucket |
| `about` | `text` | default `'Hey there! I am using Chat App'` | Status text |
| `language` | `text` | default `'en'` | `'en'` or `'ur'` |
| `theme` | `text` | default `'light'` | `'light'`, `'dark'`, `'system'` |
| `last_seen_visibility` | `text` | default `'everyone'` | `'everyone'`, `'contacts'`, `'nobody'` |
| `avatar_visibility` | `text` | default `'everyone'` | `'everyone'`, `'contacts'` |
| `about_visibility` | `text` | default `'everyone'` | `'everyone'`, `'contacts'` |
| `read_receipts_enabled` | `boolean` | default `true` | Blue tick setting |
| `is_online` | `boolean` | default `false` | Real-time presence |
| `last_seen_at` | `timestamptz` | nullable | Updated on disconnect |
| `created_at` | `timestamptz` | default `now()` | |
| `updated_at` | `timestamptz` | default `now()` | Auto-update trigger |

**Indexes:** `profiles(phone)`, `profiles(email)`
**RLS:**
- SELECT: auth users can read profiles of users in shared conversations; own profile always readable
- INSERT/UPDATE: users can only insert/update their own profile (`auth.uid() = id`)
- DELETE: not allowed

---

### 2.2 `conversations`

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | PK, default `gen_random_uuid()` | |
| `type` | `text` | NOT NULL | `'direct'` or `'group'` |
| `group_id` | `uuid` | FK → `groups.id`, nullable | Only for group conversations |
| `created_at` | `timestamptz` | default `now()` | |
| `updated_at` | `timestamptz` | default `now()` | Updated on new message (trigger) |

**Indexes:** `conversations(type)`, `conversations(group_id)`
**RLS:**
- SELECT: only members (via `conversation_members`) can read
- INSERT: authenticated users can create
- UPDATE/DELETE: not allowed directly

---

### 2.3 `conversation_members`

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | PK, default `gen_random_uuid()` | |
| `conversation_id` | `uuid` | FK → `conversations.id`, NOT NULL | |
| `user_id` | `uuid` | FK → `profiles.id`, NOT NULL | |
| `joined_at` | `timestamptz` | default `now()` | |
| `last_read_at` | `timestamptz` | nullable | For unread count calculation |

**Unique:** `(conversation_id, user_id)`
**Indexes:** `conversation_members(user_id)`, `conversation_members(conversation_id)`
**RLS:**
- SELECT: users can only see their own membership rows and co-members
- INSERT: authenticated users when creating a conversation
- UPDATE: own row only (last_read_at)
- DELETE: not allowed directly

---

### 2.4 `groups`

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | PK, default `gen_random_uuid()` | |
| `name` | `text` | NOT NULL | |
| `avatar_url` | `text` | nullable | URL in `avatars` bucket |
| `description` | `text` | nullable | |
| `created_by` | `uuid` | FK → `profiles.id`, NOT NULL | Group creator (first admin) |
| `created_at` | `timestamptz` | default `now()` | |
| `updated_at` | `timestamptz` | default `now()` | |

**RLS:**
- SELECT: group members only
- INSERT: authenticated users
- UPDATE: group admins only (checked via `group_members.is_admin`)
- DELETE: not allowed in v1

---

### 2.5 `group_members`

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | PK, default `gen_random_uuid()` | |
| `group_id` | `uuid` | FK → `groups.id`, NOT NULL | |
| `user_id` | `uuid` | FK → `profiles.id`, NOT NULL | |
| `is_admin` | `boolean` | default `false` | |
| `joined_at` | `timestamptz` | default `now()` | |
| `invited_by` | `uuid` | FK → `profiles.id`, nullable | |

**Unique:** `(group_id, user_id)`
**Indexes:** `group_members(group_id)`, `group_members(user_id)`
**RLS:**
- SELECT: group members only
- INSERT: group admins only
- UPDATE: group admins only (is_admin promotion)
- DELETE: group admins (remove member) or own row (exit group)

---

### 2.6 `messages`

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | PK, default `gen_random_uuid()` | |
| `conversation_id` | `uuid` | FK → `conversations.id`, NOT NULL | |
| `sender_id` | `uuid` | FK → `profiles.id`, NOT NULL | |
| `type` | `text` | NOT NULL | `'text'`, `'image'`, `'video'`, `'audio'`, `'document'`, `'system'` |
| `content` | `text` | nullable | Text content (nullable for media-only) |
| `media_url` | `text` | nullable | URL in Supabase Storage |
| `media_type` | `text` | nullable | MIME type |
| `media_size` | `bigint` | nullable | Bytes |
| `voice_duration` | `integer` | nullable | Seconds (for audio type) |
| `reply_to_id` | `uuid` | FK → `messages.id`, nullable | Quoted reply |
| `is_deleted_for_all` | `boolean` | default `false` | "Delete for everyone" |
| `deleted_for_sender` | `boolean` | default `false` | "Delete for me" (sender) |
| `created_at` | `timestamptz` | default `now()` | |
| `updated_at` | `timestamptz` | default `now()` | |

**Indexes:** `messages(conversation_id, created_at DESC)`, `messages(sender_id)`
**RLS:**
- SELECT: conversation members only; if `is_deleted_for_all = true`, return deleted placeholder; if `deleted_for_sender = true` and `sender_id = auth.uid()`, exclude
- INSERT: conversation members only; blocked pairs cannot message
- UPDATE: sender can update `is_deleted_for_all` within 7 minutes of `created_at`; sender can update `deleted_for_sender`
- DELETE: not allowed (soft delete via flags)

---

### 2.7 `message_status`

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | PK, default `gen_random_uuid()` | |
| `message_id` | `uuid` | FK → `messages.id`, NOT NULL | |
| `recipient_id` | `uuid` | FK → `profiles.id`, NOT NULL | |
| `delivered_at` | `timestamptz` | nullable | Set when recipient's client receives message |
| `read_at` | `timestamptz` | nullable | Set when recipient opens conversation |

**Unique:** `(message_id, recipient_id)`
**Indexes:** `message_status(message_id)`, `message_status(recipient_id)`
**RLS:**
- SELECT: sender of message or recipient
- INSERT: system/trigger only
- UPDATE: recipient can update `delivered_at` and `read_at` for own rows
- DELETE: not allowed

---

### 2.8 `blocked_users`

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | PK, default `gen_random_uuid()` | |
| `blocker_id` | `uuid` | FK → `profiles.id`, NOT NULL | User who blocked |
| `blocked_id` | `uuid` | FK → `profiles.id`, NOT NULL | User who is blocked |
| `created_at` | `timestamptz` | default `now()` | |

**Unique:** `(blocker_id, blocked_id)`
**RLS:**
- SELECT: `blocker_id = auth.uid()` only
- INSERT/DELETE: `blocker_id = auth.uid()` only

---

### 2.9 `media_files`

| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | PK, default `gen_random_uuid()` | |
| `uploader_id` | `uuid` | FK → `profiles.id`, NOT NULL | |
| `conversation_id` | `uuid` | FK → `conversations.id`, NOT NULL | |
| `storage_path` | `text` | NOT NULL | Path in Supabase Storage `media` bucket |
| `url` | `text` | NOT NULL | Public/signed URL |
| `file_name` | `text` | NOT NULL | |
| `file_type` | `text` | NOT NULL | MIME type |
| `file_size` | `bigint` | NOT NULL | Bytes |
| `created_at` | `timestamptz` | default `now()` | |

**RLS:**
- SELECT: conversation members only
- INSERT: authenticated + conversation member
- DELETE: uploader only

---

## 3. Storage Buckets

| Bucket | Access | Max File Size | Accepted Types |
|---|---|---|---|
| `avatars` | Public read, auth write (own) | 5MB | image/jpeg, image/png, image/webp |
| `media` | Auth read (members), auth write | 25MB | image/*, video/mp4, video/webm, application/pdf |
| `voice` | Auth read (members), auth write | 10MB | audio/webm, audio/mp4, audio/ogg |

---

## 4. Functions & Triggers

| Name | Type | Purpose |
|---|---|---|
| `handle_new_user()` | TRIGGER on `auth.users` INSERT | Create `profiles` row automatically on signup |
| `update_conversation_updated_at()` | TRIGGER on `messages` INSERT | Update `conversations.updated_at` for chat list sorting |
| `update_updated_at()` | TRIGGER on `profiles`, `groups` UPDATE | Auto-set `updated_at = now()` |
| `create_message_status_rows()` | TRIGGER on `messages` INSERT | Insert `message_status` rows for all conversation members except sender |

---

## 5. Realtime Configuration

Enable Realtime on:
- `messages` table: for live message delivery
- `message_status` table: for tick updates (delivered/read)
- `profiles` table: for online status (`is_online`, `last_seen_at`)

---

## 6. Auth Settings

| Setting | Value |
|---|---|
| Email auth | Enabled |
| Phone auth | Enabled (Twilio or Supabase SMS provider) |
| Email confirmation | Optional (can disable for faster onboarding) |
| JWT expiry | 3600s (1 hour) with refresh tokens |
| Redirect URL | `https://your-app.pages.dev` |

---

## 7. Environment Variables Needed from Supabase

After ChatGPT creates the Supabase project, get these values:

| Variable | Where to find |
|---|---|
| `VITE_SUPABASE_URL` | Supabase Dashboard → Project Settings → API → Project URL |
| `VITE_SUPABASE_ANON_KEY` | Supabase Dashboard → Project Settings → API → `anon` public key |

Set both in Cloudflare Pages → Settings → Environment Variables before deploying.
