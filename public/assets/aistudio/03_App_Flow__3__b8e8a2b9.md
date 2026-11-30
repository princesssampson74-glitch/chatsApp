# 03 — App Flow (User Experience)
**Project:** Chat App (Verdant Messenger)
**Version:** 1.0

> Page/route names match Stitch screen names and TRD routing table exactly.

---

## 1. Auth Flow

```
App opens
  └── SplashScreen (/)
        └── [After 2s or asset load]
              ├── User has valid session? → ChatsList (/chats)
              └── No session → Onboarding (/onboarding)

Onboarding (/onboarding)
  ├── Language selector (English / Urdu) — stored to localStorage until profile is created
  ├── "Continue" button
  │     ├── → PhoneLogin (/login/phone)
  │     └── [link] → EmailLogin (/login/email)

PhoneLogin (/login/phone)
  ├── Country code selector + phone number input
  ├── "Next" → [Supabase sends OTP] → OtpVerification (/login/otp)
  ├── Error state: "Ghalat phone number" (red helper text)
  └── Link: "Email se login karein" → EmailLogin (/login/email)

OtpVerification (/login/otp)
  ├── 6-box OTP input, auto-advance per digit
  ├── Countdown "Resend" (60s)
  ├── Loading state: spinner on Verify button
  ├── Wrong OTP: red error text
  └── Correct OTP:
        ├── New user (no profile row) → ProfileSetup (/profile/setup)
        └── Existing user → ChatsList (/chats)

EmailLogin (/login/email)
  ├── Email + Password inputs
  ├── "Login" → Supabase auth
  │     ├── Success:
  │     │     ├── New user → ProfileSetup (/profile/setup)
  │     │     └── Existing user → ChatsList (/chats)
  │     └── Error: "Email ya password ghalat hai"
  ├── "Forgot password?" → password reset email sent (toast)
  └── "Register karein" → Register (/register)

Register (/register)
  ├── Full name + Email + Password (strength bar) + Confirm password
  ├── Terms checkbox required
  ├── "Sign up" → Supabase signUp → email verify (if enabled)
  └── Success → ProfileSetup (/profile/setup)

ProfileSetup (/profile/setup)
  ├── Camera badge on avatar → open file picker or camera
  ├── Name input (required) + About input (optional)
  ├── "Save" → upsert `profiles` row → ChatsList (/chats)
  └── "Skip" → ChatsList (/chats) with default name from auth
```

---

## 2. Main App Flow (Authenticated)

### 2.1 ChatsList (/chats)

```
ChatsList (/chats)
  ├── Bottom navigation: Chats (active) | Contacts | Settings
  ├── App bar (dark green): "Chats" title, search icon, 3-dot menu
  ├── Tabs: All | Unread | Groups
  ├── Chat list items (tap → ChatConversation or GroupConversation)
  │     ├── Avatar, name, last message preview, timestamp, unread badge
  ├── Search bar (tap search icon)
  │     └── Filters list in real-time
  ├── FAB (pencil icon) → NewChat (/chats/new)
  ├── Empty state (no chats yet):
  │     └── Illustration + "Apne dosto se baat shuru karein"
  └── Desktop layout: left panel (chat list) + right panel (empty or active conversation)
```

### 2.2 ChatConversation (/chats/:chatId)

```
ChatConversation (/chats/:chatId)
  ├── App bar: back arrow, avatar, contact name, "online" / "last seen X min ago"
  │     ├── Call icon (placeholder v1)
  │     ├── Video icon (placeholder v1)
  │     └── 3-dot menu: View contact, Mute, Clear chat, Block
  ├── Message timeline (Supabase Realtime subscription)
  │     ├── Date chip ("Aaj", "Kal", "12 Nov 2026")
  │     ├── Outgoing bubble: right, #DCF8C6, ticks (grey single → grey double → blue double)
  │     ├── Incoming bubble: left, #FFFFFF
  │     ├── Voice message bubble: play button + waveform + duration
  │     └── Media bubble: image/video thumbnail + tap to preview
  ├── Long-press on message → context menu
  │     ├── Reply (shows quoted bubble in input bar)
  │     ├── Copy text
  │     ├── Delete (for me | for everyone — only within 7 min)
  │     └── Star message
  ├── Input bar (pinned bottom)
  │     ├── Emoji picker
  │     ├── Text input (auto-grows)
  │     ├── Attachment icon → bottom sheet (Camera | Gallery | Document)
  │     ├── Camera icon → browser camera capture
  │     └── Send / Mic button (send when text; hold for voice when empty)
  ├── Voice recording state (hold mic)
  │     ├── Waveform animation + timer
  │     └── Swipe left to cancel, release to send
  ├── Empty state (/chats/:chatId — no messages):
  │     └── Illustration + "Pehla message bhejein aur baat shuru karein."
  └── Tap avatar/name → ContactProfile (/contacts/:userId)
```

### 2.3 NewChat (/chats/new)

```
NewChat (/chats/new)
  ├── App bar: back arrow, "New chat", search icon
  ├── Action items: "New group" → CreateGroup | "New contact" (placeholder)
  ├── Contact list (registered users) — alphabetical, A–Z section headers
  │     └── Tap contact → open/create ChatConversation (/chats/:chatId)
  └── Search filters contact list in real-time
```

### 2.4 CreateGroup (/groups/create)

```
CreateGroup (/groups/create)
  ├── App bar: back, "New group"
  ├── Selected members chips row (with ×)
  ├── Contact list with checkboxes (green when checked)
  ├── FAB (arrow icon) when ≥ 1 member selected → Step 2
  └── Step 2: Group name input + group avatar picker → "Create"
        └── → GroupConversation (/groups/:groupId)
```

### 2.5 GroupConversation (/groups/:groupId)

```
GroupConversation (/groups/:groupId)
  ├── App bar: back, group avatar, group name, member count subtitle
  │     └── 3-dot menu: Group info, Mute, Exit group
  ├── Message timeline (same as 1-to-1 + sender name in muted color above bubble)
  │     └── System chips: "Ali ne group join kiya", "Sara ne naam badla"
  ├── Input bar: same as 1-to-1
  └── Tap header → GroupInfo (/groups/:groupId/info)
```

### 2.6 GroupInfo (/groups/:groupId/info)

```
GroupInfo (/groups/:groupId/info)
  ├── Large group avatar (admin can tap to change)
  ├── Group name (admin can tap to edit)
  ├── "Group · N members"
  ├── Description / About
  ├── Members list
  │     ├── Admin badge on admin rows
  │     └── Long-press member (admin only) → "Remove from group" | "Make admin"
  ├── "Add members" → NewChat-style picker
  ├── Shared media grid → tap → MediaPreview
  └── "Exit group" (red) → confirmation dialog → back to ChatsList
```

### 2.7 ContactProfile (/contacts/:userId)

```
ContactProfile (/contacts/:userId)
  ├── Large avatar, name, online status dot, phone number, About
  ├── Action row: Message | Call (placeholder) | Video (placeholder)
  ├── Shared media grid (4 thumbnails + "See all")
  └── "Block contact" (red) → confirmation → returns to ChatsList
```

### 2.8 MediaPreview (modal overlay)

```
MediaPreview (modal)
  ├── Dark fullscreen background
  ├── Selected image/video centered
  ├── Thumbnail strip (multi-select)
  ├── Caption input "Caption likhein..."
  ├── Edit/crop icon
  └── Green circular Send button → sends media message → returns to conversation
```

---

## 3. Settings Flow

```
Settings (/settings)
  ├── Profile header row (avatar, name, about, QR icon) → EditProfile
  ├── Menu items:
  │     ├── Account (placeholder v1)
  │     ├── Privacy → PrivacySettings (/settings/privacy)
  │     ├── Notifications → NotificationSettings (/settings/notifications)
  │     ├── Language (shows current) → inline toggle English / Urdu
  │     ├── Theme → ThemeModal (light / dark)
  │     ├── Help (placeholder v1)
  │     └── Log out (red) → confirmation → clears session → Onboarding
  └── Bottom nav: Chats | Contacts | Settings (active)

PrivacySettings (/settings/privacy)
  ├── Last seen & online: Everyone / My contacts / Nobody
  ├── Profile photo: Everyone / My contacts
  ├── About: Everyone / My contacts
  ├── Read receipts toggle (blue ticks on/off)
  │     └── Helper: "Agar ye band hai to aap bhi blue ticks nahi dekh payenge."
  └── Blocked contacts list → unblock option

NotificationSettings (/settings/notifications)
  ├── Messages: Show notifications toggle, Sound, Vibrate
  ├── Groups: Show notifications toggle, Sound, Vibrate
  └── Calls: Ringtone selector

EditProfile (/settings/profile)
  ├── Avatar with camera badge → file picker
  ├── Name input (max 25 chars with counter)
  ├── About input (max 139 chars with counter)
  ├── Phone number (locked — with lock icon + helper text)
  └── "Save" (top right green) → upsert profiles → back to Settings

ThemeModal (from Settings)
  ├── "Light" option (selected: green radio)
  ├── "Dark" option
  └── "System default" option
```

---

## 4. Desktop Layout Behavior

| Screen | Mobile | Desktop |
|---|---|---|
| ChatsList | Full screen list | Left panel (350px) + right panel (empty or conversation) |
| ChatConversation | Full screen | Rendered in right panel of ChatsList desktop |
| Settings | Full screen | Left sidebar menu + right panel content |
| Auth screens | Full screen centered | Card (max-width 420px) centered on grey background |
| ContactProfile | Full screen | Centered card (max-width 480px) |
| CreateGroup | Full screen | Left: contact list; Right: selected members panel |

---

## 5. States (All Screens)

| State | Behavior |
|---|---|
| Loading | Skeleton loaders for lists; spinner on buttons |
| Empty | Illustration + friendly message (see screens 8, 10) |
| Error | Red toast at bottom OR red inline text under field |
| Offline | Yellow banner "Internet nahi hai — messages baad mein bhejein ge" |
| Success | Green toast (e.g., "Profile save ho gayi") |
| Typing | "typing..." below contact name in app bar |

---

## 6. Navigation Summary

| From | Action | Destination |
|---|---|---|
| SplashScreen | Auto (2s) | Onboarding or ChatsList |
| Onboarding | "Continue" | PhoneLogin |
| PhoneLogin | "Next" (OTP sent) | OtpVerification |
| PhoneLogin | "Email se login" | EmailLogin |
| OtpVerification | Verified (new) | ProfileSetup |
| OtpVerification | Verified (existing) | ChatsList |
| EmailLogin | Success (new) | ProfileSetup |
| EmailLogin | Success (existing) | ChatsList |
| EmailLogin | "Register karein" | Register |
| Register | Success | ProfileSetup |
| ProfileSetup | "Save" / "Skip" | ChatsList |
| ChatsList | Tap chat | ChatConversation or GroupConversation |
| ChatsList | FAB | NewChat |
| ChatConversation | Tap header | ContactProfile |
| NewChat | Tap "New group" | CreateGroup |
| NewChat | Tap contact | ChatConversation |
| CreateGroup | "Create" | GroupConversation |
| GroupConversation | Tap header | GroupInfo |
| GroupInfo | "Exit group" | ChatsList |
| ContactProfile | "Message" | ChatConversation |
| MediaPreview | "Send" | Back to conversation |
| Settings | "Privacy" | PrivacySettings |
| Settings | "Notifications" | NotificationSettings |
| Settings | Profile row | EditProfile |
| Settings | "Log out" | Onboarding |
