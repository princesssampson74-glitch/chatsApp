# 07 — Final Fix Prompt (Google AI Studio ke liye)
**Project:** Chat App (Verdant Messenger)
**Ye file:** Existing code mein saari missing features aur bugs fix karne ke liye

---

## AI Studio ko ye message bhejo (copy-paste ready):

---

```
Mera Verdant Messenger chat app abhi partially bana hua hai. Neeche di gayi saari cheezein ek ek karke fix karo aur complete karo. Koi bhi cheez skip mat karo. Code ka design aur structure bilkul same rakho — sirf jo cheezein neeche likhi hain wo fix/add karo.

---

## FIX 1 — bun.lock file DELETE karo
repo root mein `bun.lock` file hai — ise DELETE karo. Sirf `package-lock.json` rakhna hai. Cloudflare build fail hoti hai `bun.lock` ki wajah se.

---

## FIX 2 — Voice Call aur Video Call (WebRTC)
Abhi Call aur Video buttons sirf toast dikhate hain. Inhe real WebRTC calls se replace karo:

- `src/services/callService.ts` banao — WebRTC peer connection logic
- `src/pages/CallScreen.tsx` banao — full screen call UI:
  - Voice call: avatar centered, timer, mute button, speaker button, end call (red button)
  - Video call: local video (picture-in-picture bottom right), remote video full screen, mute, camera flip, end call
- Routes add karo: `/call/:userId?type=voice` aur `/call/:userId?type=video`
- `ConversationThreadPane.tsx` mein Phone aur Video buttons ko CallScreen par navigate karo (mobile pe bhi visible karein — sirf `sm:flex` nahi, `flex` rakho)
- `ContactProfile.tsx` mein bhi same — Call aur Video buttons CallScreen par jayen
- Supabase Realtime channel use karo signaling ke liye: `call_signal` channel
- Call states: ringing, connected, ended, declined
- In-call controls: mute mic, speaker on/off, camera on/off (video), end call

---

## FIX 3 — Image/Media Send bilkul kaam kare
Attachment button kaam karta hai lekin ye cheezein missing hain:

- **Gallery:** multiple images/videos select ho saken (pehle se hai lekin confirm karo)
- **Camera:** browser camera se live photo khincna
- **Document:** PDF, DOC, TXT files
- **Media Preview Modal:** bhejne se pehle caption likhne ka option, thumbnails strip
- **Image lightbox:** received/sent image tap karne par full screen preview
- Confirm karo ke `storageService.ts` mein `uploadFile()` Supabase Storage pe actually upload kare — agar fallback mock hai to Supabase ka real upload lagao
- Video messages: thumbnail show ho aur tap karne par play ho

---

## FIX 4 — New Contact Add Karna
NewChat screen mein sirf existing registered users dikhte hain. Phone number se naya contact add karne ka option chahiye:

- `NewChat.tsx` mein "New Contact" button ka dialog/page banao
- Form: Naam + Phone number (ya email)
- Submit karne par: us number/email ko search karo app ke users mein — agar mile to chat kholo, nahi to "Ye user abhi app par nahi hai" show karo
- `src/pages/AddContact.tsx` page banao route `/contacts/add` ke saath

---

## FIX 5 — Group Join via Invite Link
Abhi group sirf create hota hai. Invite link se join karne ka feature add karo:

- `GroupInfo.tsx` mein "Invite Link" button add karo — link generate ho aur copy ho clipboard mein
- Link format: `https://[app-url]/join/[group-id]-[token]`
- Route `/join/:token` banao — `src/pages/JoinGroup.tsx`
- JoinGroup page: group ka naam aur avatar dikhaO, "Join Group" button
- Backend: `groups` table mein `invite_token` column (ChatGPT Supabase step pe add hoga — Backend Schema mein note kar do)
- RLS: anyone with valid token can read group basic info and join

---

## FIX 6 — Settings — Saare Options Kaam Karein
Settings page mein kuch items placeholder hain:

- **Account:** `src/pages/AccountSettings.tsx` banao — route `/settings/account`
  - Phone number change (OTP verify karke)
  - Email change
  - Password change
  - Delete account option (red, confirmation dialog)
- **Help:** `src/pages/HelpPage.tsx` banao — route `/settings/help`
  - FAQ accordion (5-6 common questions)
  - "Contact Support" — email link
- **Privacy Settings** (`PrivacySettings.tsx`) — already hai, confirm karo ke saare toggles actually `profiles` table update karen:
  - last_seen_visibility
  - avatar_visibility
  - about_visibility
  - read_receipts_enabled
  - Blocked contacts list dikhao aur unblock karne ka option
- **Notification Settings** — already hai, confirm karo toggles localStorage mein save hon aur Web Push permission request ho

---

## FIX 7 — Starred Messages
Message ko star karne ka feature hai lekin starred messages dekhne ki jagah nahi:

- Settings mein "Starred Messages" item add karo
- Route `/settings/starred` aur `src/pages/StarredMessages.tsx` banao
- Starred messages Supabase se load hon (`messages` table mein `is_starred` column — Backend Schema mein add karo)
- Har message ke liye conversation ka naam bhi dikhaO

---

## FIX 8 — Mobile mein Call/Video buttons visible hon
`ConversationThreadPane.tsx` mein Phone aur Video buttons sirf `sm:flex` (desktop) par dikhte hain. Mobile par bhi dikhne chahiye — `hidden sm:flex` ki jagah sirf `flex` karo.

---

## FIX 9 — Offline Banner
Jab internet na ho:

- `src/hooks/useOnlineStatus.ts` already hai — confirm karo ke ye kaam karta hai
- App ke top mein yellow banner dikhaO: "Internet connection nahi hai"
- Banner automatically hat jaye jab connection wapis aaye

---

## FIX 10 — PWA — Mobile par Install Ho
App mobile par install honi chahiye (Add to Home Screen):

- `vite.config.ts` mein PWA already configured hai — confirm karo ke ye theek hai
- `src/components/ui/PWAInstallButton.tsx` already hai — Settings page mein dikhao
- iOS Safari ke liye: manifest ka `display: standalone` aur apple-touch-icon theek ho
- Test: Chrome mobile par "Add to Home Screen" prompt aaye

---

## FIX 11 — RTL (Urdu) Mein Saari Cheezein Theek Hon
Language Urdu select karne par:

- `<html dir="rtl" lang="ur">` set ho
- Chat bubbles flip hon: outgoing left, incoming right
- Back arrow flip ho
- Input bar RTL cursor ho
- Settings list items RTL hon
- Noto Nastaliq Urdu font load ho
- Confirm karo ke `languageStore.ts` mein ye saari cheezein apply hoti hain

---

## FIX 12 — Dark Mode Poora Kaam Kare
Theme dark select karne par:

- `<html class="dark">` set ho
- Saari screens dark mode support karein (Tailwind `dark:` classes)
- ThemeModal se change hone par turant apply ho (page refresh ki zaroorat na ho)
- `themeStore.ts` mein localStorage mein save ho aur page load par apply ho

---

## FIX 13 — Deployment ke liye Final Checks
- `bun.lock` DELETE (FIX 1 mein bhi hai — double confirm)
- `.npmrc` mein `legacy-peer-deps=true` hai — confirm karo
- `public/_redirects` mein `/* /index.html 200` hai — confirm karo
- `package.json` mein `"build": "vite build"` hai — confirm karo
- Koi bhi hardcoded Supabase URL ya key nahi — sirf `import.meta.env.VITE_*` use ho
- TypeScript errors zero hon (`tsc --noEmit` clean pass kare)
- `server.ts` aur Express wali cheezein sirf dev ke liye hain — production build mein nahi aani chahiye (Cloudflare static hosting hai)

---

## FIX 14 — Backend Schema Updates (ChatGPT ke liye note)
Ye columns ChatGPT Supabase step par add kare:
- `groups` table: `invite_token TEXT UNIQUE` column
- `messages` table: `is_starred BOOLEAN DEFAULT false` column
- Naya route `/join/:token` ke liye RLS policy: anyone can read group name/avatar if invite_token matches

---

## Kaam khatam hone ke baad mujhe batao:
1. Kaunsi files create/update ki gayi
2. Koi TypeScript error hai?
3. `bun.lock` delete hua ya nahi?
4. PWA aur RTL confirm theek hai?
```

---

## Is Fix Prompt Ko Kaise Use Karein:

1. **Google AI Studio** mein apna existing Verdant Messenger project kholo
2. Upar diya gaya poora prompt **copy** karo
3. AI Studio ke chat mein **paste** karo
4. **High Thinking Mode** enable karo
5. Send karo aur wait karo — ye thoda waqt lega

Jab kaam ho jaye → **GitHub Export** karo → mujhe batao.
