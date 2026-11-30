# 06 — Implementation Plan
**Project:** Chat App (Verdant Messenger)
**Builder:** Google AI Studio (Pass 1 + Pass 2)
**UI Source:** Google Drive — `ChatApp_UI_Stitch.zip`

---

## ⚠️ CRITICAL INSTRUCTION FOR GOOGLE AI STUDIO

1. **UI Zip is the design source of truth.** Attached from Google Drive (`ChatApp_UI_Stitch.zip`). Use its HTML/CSS as the visual and structural base for every component and page. Do NOT invent new design.
2. **Build everything in one pass** (`Follow the plan` message = Pass 1). Do not stop mid-way.
3. **Tech stack:** React 18 + TypeScript + Vite + Tailwind CSS + Supabase JS + React Router v6 + Zustand + React Query.
4. **No hardcoded keys.** All Supabase credentials via `import.meta.env.VITE_SUPABASE_URL` and `import.meta.env.VITE_SUPABASE_ANON_KEY`.
5. **Cloudflare-ready output:** `npm run build` → `dist/`, `public/_redirects`, `.npmrc` with `legacy-peer-deps=true`, `package-lock.json` (not `bun.lock`).

---

## 1. Build Order (Internal Execution Sequence)

AI Studio follows this order internally. This is not a phase-wise user prompt — it is a single build plan.

### Stage 1 — Project Bootstrap
- Init Vite + React + TypeScript project
- Install dependencies: `@supabase/supabase-js`, `react-router-dom`, `zustand`, `@tanstack/react-query`, `tailwindcss`, `vite-plugin-pwa`
- Create `.npmrc` with `legacy-peer-deps=true`
- Create `public/_redirects` with `/* /index.html 200`
- Configure `tailwind.config.ts` with all design tokens from `verdant_messenger/DESIGN.md` (colors, typography, spacing, border-radius, shadows)
- Set up Google Fonts import in `index.html`: Inter, Noto Sans Arabic, Noto Nastaliq Urdu
- Create `src/lib/supabase.ts` with env-var-only client
- Create `.env.example` with all required variables

### Stage 2 — Design System Components (from Zip)
Convert Zip HTML/CSS into reusable React components:
- `Avatar` — circular, initials fallback, online dot variant
- `Badge` — unread count pill, `#25D366`
- `Button` — primary (green fill), secondary (outlined), destructive (red text)
- `Input` — 8px radius, floating label, error state, password show/hide
- `AppBar` — dark green `#075E54`, back arrow, title, right icons
- `BottomNav` — 3 tabs: Chats / Contacts / Settings
- `ChatBubble` — outgoing (`#DCF8C6` right, tail BR=0) + incoming (`#FFFFFF` left, tail BL=0); RTL flipped variant; timestamp + ticks
- `TickIcon` — single grey / double grey / double blue (`#34B7F1`)
- `MessageInput` — emoji icon, text field, attach, camera, send/mic FAB
- `DesktopShell` — split-pane layout: left panel (360px) + right fluid panel
- `ListItem` — avatar + name + preview + time + badge
- `SettingsListItem` — icon + label + value/arrow
- `Toggle` — green on / grey off
- `SystemChip` — centered date chip / system message
- `SearchBar` — `#F0F2F5` fill, rounded-full
- `EmptyState` — illustration placeholder + heading + subtext
- `ThemeModal` — Light / Dark / System options
- `MediaPreviewModal` — fullscreen dark, thumbnail strip, caption, send
- `Toast` — success (green) / error (red), bottom of screen

### Stage 3 — Auth Flow Pages (from Zip screens 1–7)
Build all public pages in order:
1. `SplashScreen` (`/`) — logo, 2s auto-advance logic, session check
2. `Onboarding` (`/onboarding`) — language toggle, Continue button, link to email login
3. `PhoneLogin` (`/login/phone`) — country code + phone, Supabase OTP send, error state
4. `OtpVerification` (`/login/otp`) — 6-box OTP, countdown resend, Supabase verify, loading state
5. `EmailLogin` (`/login/email`) — email + password, Supabase signIn, forgot password, error
6. `Register` (`/register`) — full name + email + password + strength bar + terms checkbox, Supabase signUp
7. `ProfileSetup` (`/profile/setup`) — avatar upload to `avatars` bucket, name, about, upsert `profiles`

Auth routing: `useAuth` hook with `onAuthStateChange`. `PrivateRoute` wrapper for all `/chats`, `/groups`, `/settings` routes.

### Stage 4 — Chats List & Real-time Infrastructure
8. `ChatsList` (`/chats`) — fetch conversations + members, real-time subscription on `conversations`, tabs (All/Unread/Groups), search, unread badge, desktop split-pane shell, RTL variant

Set up Supabase Realtime subscription pattern in `useRealtime.ts`:
```ts
supabase
  .channel(`conversation:${conversationId}`)
  .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `conversation_id=eq.${conversationId}` }, handleNewMessage)
  .subscribe()
```

Set up Zustand stores: `authStore`, `themeStore`, `languageStore`.

### Stage 5 — Chat Conversation (Core Feature)
9. `ChatConversation` (`/chats/:chatId`) — full message timeline, real-time subscription, outgoing/incoming bubbles, tick system, reply, long-press context menu, voice recording (Web Audio API), media attachment (file picker), camera capture, empty state, RTL bubble flip variant
10. `NewChat` (`/chats/new`) — contacts list from `profiles`, start/open conversation
11. `MediaPreview` (modal) — multi-select thumbnail strip, caption, send

Delivery status flow:
- On send: insert message → `message_status` rows created by DB trigger (delivered_at = null, read_at = null) → sender sees single grey tick
- On recipient's client connect: update `delivered_at` → double grey tick
- On recipient open conversation: update `read_at` for all messages → double blue tick
- Realtime subscription on `message_status` updates sender's tick in real-time

### Stage 6 — Group Chat
12. `CreateGroup` (`/groups/create`) — 2-step: select members + set name/avatar, insert into `groups` + `group_members` + `conversations` + `conversation_members`
13. `GroupConversation` (`/groups/:groupId`) — same as direct chat + sender name above bubble (muted color per sender) + system message chips
14. `GroupInfo` (`/groups/:groupId/info`) — member list, admin badge, add/remove (admin only), exit group, shared media grid

### Stage 7 — Contacts & Profile
15. `ContactProfile` (`/contacts/:userId`) — profile data, online status dot, action row (Message / Call placeholder / Video placeholder), shared media, block button
16. i18n setup: `src/i18n/en.ts` and `src/i18n/ur.ts` with all UI strings; wire to language store; apply `dir` and font on `<html>`

### Stage 8 — Settings Flow
17. `Settings` (`/settings`) — all menu items, language toggle (immediate effect), theme modal trigger, logout with session clear
18. `PrivacySettings` (`/settings/privacy`) — all toggles/selectors wired to `profiles` table updates
19. `NotificationSettings` (`/settings/notifications`) — toggles, Web Push permission request on first enable
20. `EditProfile` (`/settings/profile`) — avatar upload, name + about with char counters, phone locked
21. `ThemeModal` — sets theme in `themeStore` + updates `profiles.theme` + applies `dark` class on `<html>`

### Stage 9 — Polish & Cross-cutting
- Loading skeletons on all list screens
- Error boundaries per route
- Offline banner (navigator.onLine + event listener)
- Toast notifications system
- PWA: `vite-plugin-pwa` config, `manifest.json` (name, icons, theme_color `#075E54`, display: standalone)
- Dark mode: Tailwind `darkMode: 'class'`, wire to `themeStore`
- All `<img>` tags with descriptive `alt` text
- 44×44px minimum touch targets
- `aria-label` on all icon-only buttons
- Keyboard navigation check on auth forms

### Stage 10 — Supabase-ready Services Layer
Create service files (no Supabase project connected yet — these are ready to wire):
- `src/services/authService.ts`
- `src/services/conversationService.ts`
- `src/services/messageService.ts`
- `src/services/profileService.ts`
- `src/services/groupService.ts`
- `src/services/storageService.ts`

Each service uses only `import.meta.env.VITE_*` variables via the shared `supabase.ts` client.

---

## 2. Dependencies (package.json)

```json
{
  "dependencies": {
    "@supabase/supabase-js": "^2.x",
    "@tanstack/react-query": "^5.x",
    "react": "^18.x",
    "react-dom": "^18.x",
    "react-router-dom": "^6.x",
    "zustand": "^4.x"
  },
  "devDependencies": {
    "@types/react": "^18.x",
    "@types/react-dom": "^18.x",
    "@vitejs/plugin-react": "^4.x",
    "autoprefixer": "^10.x",
    "postcss": "^8.x",
    "tailwindcss": "^3.x",
    "typescript": "^5.x",
    "vite": "^5.x",
    "vite-plugin-pwa": "^0.x"
  }
}
```

---

## 3. File Checklist (Output Verification)

Before Pass 2, AI Studio should verify all these exist:

**Config & Root:**
- [ ] `package.json` with correct build script (`"build": "vite build"`)
- [ ] `package-lock.json` (not `bun.lock` or `bun.lockb`)
- [ ] `.npmrc` → `legacy-peer-deps=true`
- [ ] `public/_redirects` → `/* /index.html 200`
- [ ] `public/manifest.json`
- [ ] `tailwind.config.ts` with all DESIGN.md tokens
- [ ] `vite.config.ts`
- [ ] `.env.example`

**Pages (20 screens):**
- [ ] SplashScreen, Onboarding, PhoneLogin, OtpVerification, EmailLogin, Register, ProfileSetup
- [ ] ChatsList, ChatConversation, NewChat, CreateGroup, GroupConversation, GroupInfo
- [ ] ContactProfile, MediaPreview (modal)
- [ ] Settings, PrivacySettings, NotificationSettings, EditProfile
- [ ] ThemeModal (modal)

**Core files:**
- [ ] `src/lib/supabase.ts` (env vars only, no hardcoded keys)
- [ ] `src/hooks/useAuth.ts`, `useMessages.ts`, `usePresence.ts`, `useRealtime.ts`
- [ ] `src/store/authStore.ts`, `themeStore.ts`, `languageStore.ts`
- [ ] `src/i18n/en.ts`, `ur.ts`
- [ ] `src/services/*.ts` (all 6 service files)

---

## 4. Pass 2 — Compare & Finalize

Pass 2 message (user sends):
> "In files ko dobara se analyze kr k Dekho or compare kro k hmari website ma Jo Jo Cheezen Rehti Hain unhe thk kro or Kam final kro. Sath hi UI ko Google Drive wali Zip ke code se compare kro aur jahan design Zip se different ho wahan usy Zip ke mutabiq thk kro."

Pass 2 checklist for AI Studio:
- [ ] All 20 screens match Stitch Zip design (colors, layout, typography, components)
- [ ] RTL screens work correctly (Urdu language toggle)
- [ ] Dark mode works (ThemeModal + `dark` class)
- [ ] All `href="#"` replaced with React Router `<Link>` or `navigate()`
- [ ] All navigation flows match `03_App_Flow.md`
- [ ] Supabase service layer complete (all CRUD and realtime hooks)
- [ ] No hardcoded Supabase keys anywhere
- [ ] `public/_redirects` present
- [ ] `.npmrc` present with `legacy-peer-deps=true`
- [ ] `package-lock.json` present (no `bun.lock`)
- [ ] PWA manifest and service worker configured
- [ ] All images have `alt` text
- [ ] Loading, empty, error states on all data-fetching screens
- [ ] TypeScript: no `any` types (use Supabase generated types)

---

## 5. Post-Build Steps (After GitHub Export)

1. **GitHub Export:** AI Studio → Export to GitHub → new repo → push to `main`
2. **ChatGPT:** Give 6 files + repo URL → ChatGPT creates Supabase project + database (Backend Schema) + pushes code fixes to `main` directly (no PR)
3. **Cloudflare:** Set env variables (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) → import GitHub repo → deploy
4. **Verify:** App loads, auth works, real-time messages work, RTL works, dark mode works
5. **Images:** After verification, go through image workflow (Section 9 of Master Prompt)
