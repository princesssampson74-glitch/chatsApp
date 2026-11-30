# 04 — UI/UX Design Brief (Stitch Design Based)
**Project:** Chat App (Verdant Messenger)
**UI Source of Truth:** Google Drive — `ChatApp_UI_Stitch.zip`

---

## ⚠️ CRITICAL INSTRUCTION FOR GOOGLE AI STUDIO

**The UI Zip attached from Google Drive (`ChatApp_UI_Stitch.zip`) is the SINGLE SOURCE OF TRUTH for all visual design.**

- Use the Zip's HTML/CSS code as the **direct base** for every screen's layout, structure, and visual design.
- Do **NOT** invent a new design. Do **NOT** change colors, typography, spacing, component shapes, border radii, or layout structure.
- Convert each `code.html` from the Zip into the matching React + TypeScript component (see Screen-to-Route table in TRD).
- Wire up data, auth, navigation, and real-time — do **not** redesign.
- Tailwind CSS classes in the Zip map directly to design tokens in `tailwind.config.ts` — keep them.
- RTL (`*_rtl` folders) → switch `dir="rtl"` and fonts when language is `'ur'`.
- Dark mode (`screen_choose_theme_dark_light_modal`) → `class="dark"` on `<html>` element.

---

## 1. Design System Name & Identity

**System name:** Verdant Messenger
**Design file:** `verdant_messenger/DESIGN.md` inside Zip
**Visual character:** Modern Utility with Tactile Undertones — utility-driven, scannable, familiar to WhatsApp users

---

## 2. Color Palette (Design Tokens)

Extract these from `verdant_messenger/DESIGN.md` and wire into `tailwind.config.ts`:

| Token | Hex | Usage |
|---|---|---|
| `primary` | `#006D2F` | FAB, active states, checkboxes, key CTA |
| `primary-container` | `#25D366` | Sent message tick color reference, accent |
| `secondary` | `#1C695F` | — |
| `on-secondary` | `#FFFFFF` | App bar text/icons |
| `surface` | `#FFF8F1` | Main page backgrounds |
| `surface-container-lowest` | `#FFFFFF` | Input fields, incoming bubbles |
| `on-surface` | `#1E1B17` | Primary text |
| `on-surface-variant` | `#3C4A3D` | Secondary text, timestamps |
| `outline` | `#6C7B6B` | Borders, dividers |
| `error` | `#BA1A1A` | Error text, destructive actions |
| `background` | `#FFF8F1` | App background |

**Chat-specific colors (not in DESIGN.md tokens — from Stitch HTML):**
| Element | Color |
|---|---|
| App bar / Headers | `#075E54` (dark green) |
| Chat wallpaper background | `#ECE5DD` |
| Outgoing bubble | `#DCF8C6` |
| Incoming bubble | `#FFFFFF` |
| Read tick (blue) | `#34B7F1` |
| Sent/Delivered tick (grey) | `#8696A0` |
| Unread badge | `#25D366` with white text |

**Dark mode surface tokens** (from DESIGN.md `inverse-*`):
| Token | Hex |
|---|---|
| `inverse-surface` | `#33302B` |
| `inverse-on-surface` | `#F7F0E7` |
| Dark app background | `#0B141A` |
| Dark surface | `#202C33` |

---

## 3. Typography

Font families from `verdant_messenger/DESIGN.md`:

| Variant | Font | Size | Weight | Line Height |
|---|---|---|---|---|
| `display-lg` | Inter | 32px | 700 | 40px |
| `headline-lg` | Inter | 24px | 600 | 32px |
| `headline-md` | Inter | 20px | 600 | 28px |
| `headline-sm` | Inter | 16px | 600 | 24px |
| `body-lg` | Inter | 16px | 400 | 24px |
| `body-md` | Inter | 14px | 400 | 20px |
| `body-sm` | Inter | 12px | 400 | 16px |
| `label-lg` | Inter | 14px | 500 | 20px |
| `label-md` | Inter | 12px | 500 | 16px |
| `timestamp` | Inter | 11px | 400 | 14px |
| `rtl-headline-lg` | Noto Sans Arabic | 24px | 600 | 36px |
| `rtl-body-lg` | Noto Sans Arabic | 16px | 400 | 26px |
| `rtl-urdu-body-lg` | Noto Nastaliq Urdu | 16px | 400 | 34px |
| `rtl-urdu-body-md` | Noto Nastaliq Urdu | 14px | 400 | 30px |

Font loading: Google Fonts CDN for Inter, Noto Sans Arabic, Noto Nastaliq Urdu.

---

## 4. Spacing & Border Radius Tokens

From `verdant_messenger/DESIGN.md`:

| Token | Value |
|---|---|
| `space-xs` | 0.25rem (4px) |
| `space-sm` | 0.5rem (8px) |
| `space-md` | 0.75rem (12px) |
| `space-lg` | 1rem (16px) |
| `space-xl` | 1.5rem (24px) |
| `gutter` | 1rem |
| `gutter-mobile` | 0.5rem |
| `margin` | 1.5rem |
| `margin-mobile` | 1rem |
| `rounded-sm` | 0.25rem |
| `rounded` | 0.5rem (8px) — inputs, buttons, general cards |
| `rounded-md` | 0.75rem |
| `rounded-lg` | 1rem |
| `rounded-xl` | 1.5rem |
| `rounded-full` | 9999px — avatars, badges, pills, search bar |

---

## 5. Shadows & Elevation

| Component | Shadow |
|---|---|
| App bar | `0 1px 2px rgba(0,0,0,0.12)` |
| Chat bubbles | `0 1px 0.5px rgba(11,20,26,0.13)` |
| FAB | `0 4px 10px rgba(0,0,0,0.24)` |
| Dark mode surfaces | `1px solid rgba(255,255,255,0.08)`, no shadow blur |

---

## 6. Component Specifications

### Chat Bubbles
- **Outgoing:** `#DCF8C6`, right-aligned, `border-radius: 8px 8px 0px 8px` (LTR)
- **Incoming:** `#FFFFFF`, left-aligned, `border-radius: 8px 8px 8px 0px` (LTR)
- **RTL flip:** outgoing `border-radius: 8px 8px 8px 0px`; incoming `8px 8px 0px 8px`
- Max width: 75% of container
- Vertical gap: 0.25rem same sender, 0.5rem between senders
- Timestamp + ticks: `11px`, bottom-right of bubble

### Tick Icons
- Single grey: sent
- Double grey: delivered
- Double blue (`#34B7F1`): read

### App Bar
- Background: `#075E54`
- Text/icons: `#FFFFFF`
- Shadow: `0 1px 8px rgba(0,0,0,0.08)`
- Height: 56px mobile, 64px desktop

### Bottom Navigation (Mobile)
- 3 tabs: Chats | Contacts | Settings
- Active: `#075E54` icon + label
- Background: `#FFFFFF`
- Border top: `1px solid #E9EDEF`

### Input Composer Bar
- Background: `#FFFFFF`
- Text field: auto-growing, `rounded-full` pill on mobile
- Emoji, attachment, camera icons: left cluster
- Send/mic button: `#25D366` circular FAB, right side

### FAB (New Chat)
- 56px circle, `#25D366`, white pencil icon
- Anchored: bottom-trailing, 16px from edge + safe-area

### Search Bar
- `#F0F2F5` fill, `rounded-full`, embedded search icon

### Avatar
- Circular, 40px list items, 48px app bar contact, 72px profile screens
- Fallback: initials on `#D1E7DD` background

### Unread Badge
- `#25D366` background, white text, `rounded-full`, min-width 20px

### Settings List Items
- Icon (24px outlined) + label + right arrow or value
- Hover: `#F5F6F6` overlay

### Toggle / Switch
- `#25D366` when on; grey when off

---

## 7. Screen-to-Route-to-Zip Mapping

| Stitch Zip Folder(s) | Route | Notes |
|---|---|---|
| `screen_1_splash_screen` + `_desktop` | `/` | 2s auto-advance |
| `screen_2_onboarding_welcome` + `_english` + `_rtl` + `_desktop` | `/onboarding` | Language toggle wires dir + fonts |
| `screen_3_phone_login` + `_desktop` | `/login/phone` | |
| `screen_4_otp_verification` + `_desktop` | `/login/otp` | |
| `screen_5_email_login` + `_desktop` | `/login/email` | |
| `screen_6_register_sign_up` + `_desktop` | `/register` | |
| `screen_7_profile_setup` + `_desktop` | `/profile/setup` | |
| `screen_8_chats_list_home` + `_english` + `_rtl` + `_desktop` | `/chats` | RTL + EN variants |
| `screen_9_chat_conversation_1_to_1` + `_english` + `_rtl` + `_desktop` | `/chats/:chatId` | RTL bubble flip |
| `screen_10_empty_chat_state` + `_desktop` | `/chats/:chatId` | Empty state within conversation |
| `screen_11_new_chat_contacts` + `_desktop` | `/chats/new` | |
| `screen_12_create_group` + `_desktop` | `/groups/create` | |
| `screen_13_group_chat_conversation` + `_desktop` | `/groups/:groupId` | |
| `screen_14_group_info` + `_desktop` | `/groups/:groupId/info` | |
| `screen_15_contact_user_profile` + `_desktop` | `/contacts/:userId` | |
| `screen_16_media_preview` + `_desktop` | Modal | |
| `screen_17_settings_standard` + `_rtl` + `_desktop` | `/settings` | |
| `screen_18_privacy_settings` + `_desktop` | `/settings/privacy` | |
| `screen_19_notifications_settings` + `_desktop` | `/settings/notifications` | |
| `screen_20_edit_profile` + `_desktop` | `/settings/profile` | |
| `screen_choose_theme_dark_light_modal` | Modal from `/settings` | Wires dark class on html |

---

## 8. Responsive Behavior

| Breakpoint | Layout |
|---|---|
| `< 768px` (mobile) | Single-pane, bottom nav, full-screen screens, slide transitions |
| `>= 768px` (desktop/tablet) | Split-pane: left panel 360–420px fixed + right fluid; sidebar for settings; auth screens centered card max-width 420px |

Zip contains both `screen_X_name` (mobile) and `screen_X_name_desktop` for every screen — use both.

---

## 9. RTL / Urdu Behavior

- When user selects Urdu language:
  - `<html dir="rtl" lang="ur">`
  - Font: `Noto Nastaliq Urdu` for body text, `Noto Sans Arabic` for UI labels
  - Chat bubbles: flip alignment (outgoing left, incoming right)
  - Icons that have direction (back arrows, chevrons) flip via `scale-x(-1)` or `rtl:` Tailwind variant
  - Input bar text: RTL cursor
  - All RTL variants are in Zip — reference `*_rtl` folders

---

## 10. Accessibility Notes

- All images must have descriptive `alt` text
- Interactive elements: minimum 44×44px touch target
- Color contrast: WCAG AA for all text on backgrounds (verified by design tokens)
- Focus rings: visible on keyboard navigation
- `aria-label` on icon-only buttons (send, attach, mic, emoji)
- Semantic HTML: `<header>`, `<main>`, `<nav>`, `<button>`, `<input>`

---

## 11. Known Gaps in Zip (AI Studio Should Handle)

1. `href="#"` dead links in Zip — wire all navigation in React Router.
2. No actual JavaScript interaction in Zip HTML — all functionality added in React.
3. Temporary Google avatar images in Zip — replace with Supabase Storage URLs or initials fallback.
4. `screen_17_settings` folder has no `screen.png` — use `screen_17_settings_standard` as reference.
5. Voice message waveform is a static visual in Zip — implement with Web Audio API in React.
