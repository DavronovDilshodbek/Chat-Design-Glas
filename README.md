<div align="center">

<img src="docs/screenshots/hero-dark.png" alt="Vesper — Liquid Glass Messenger in Obsidian Dark" width="100%" />

<br />
<br />

# Vesper — Liquid Glass Messenger

**A modern glassmorphism chat interface — frosted translucent glass containers with crisp white borders and soft drop shadows, semi-transparent incoming and outgoing bubbles, a floating glass composer, and a sleek dark-mode aesthetic over softly blurred alpine light.**

<br />

<a href="https://react.dev"><img alt="React 19" src="https://img.shields.io/badge/React-19-0b1220?style=for-the-badge&logo=react&logoColor=61DAFB&labelColor=111827" /></a>&nbsp;
<a href="https://www.typescriptlang.org"><img alt="TypeScript 7" src="https://img.shields.io/badge/TypeScript-7-0b1220?style=for-the-badge&logo=typescript&logoColor=3178C6&labelColor=111827" /></a>&nbsp;
<a href="https://vite.dev"><img alt="Vite 8" src="https://img.shields.io/badge/Vite-8-0b1220?style=for-the-badge&logo=vite&logoColor=FFD028&labelColor=111827" /></a>&nbsp;
<a href="https://tailwindcss.com"><img alt="Tailwind CSS v4" src="https://img.shields.io/badge/Tailwind%20CSS-v4-0b1220?style=for-the-badge&logo=tailwindcss&logoColor=38BDF8&labelColor=111827" /></a>&nbsp;
<a href="https://motion.dev"><img alt="Motion 12" src="https://img.shields.io/badge/Motion-12-0b1220?style=for-the-badge&logo=framer&logoColor=FFFFFF&labelColor=111827" /></a>&nbsp;
<img alt="13 unit tests passing" src="https://img.shields.io/badge/node%3Atest-13%20passing-0b1220?style=for-the-badge&logo=nodedotjs&logoColor=5FA04E&labelColor=111827" />

<br />
<br />

<a href="#screenshots"><b>Screenshots</b></a>&nbsp;·&nbsp;<a href="#features"><b>Features</b></a>&nbsp;·&nbsp;<a href="#tech-stack"><b>Tech Stack</b></a>&nbsp;·&nbsp;<a href="#getting-started"><b>Getting Started</b></a>&nbsp;·&nbsp;<a href="#project-structure"><b>Project Structure</b></a>

</div>

---

## Overview

**Vesper** is a fully interactive, front-end-only messenger built as a showcase of high-end UI/UX craft. It pairs an Apple-inspired **Liquid Glass** design language — layered highlights, specular rims, caustic light and real backdrop blur — with a complete messaging playground: direct chats, groups, broadcast channels, rich media attachments, polls and quizzes, voice notes, scheduled sends, admin tools, calls and global search.

Everything works out of the box — **no backend, no API keys, no sign-up**. Conversations, uploads, calls, typing indicators and contextual replies are simulated locally, while your whole session (theme, profile, drafts, scheduled messages, vault…) is persisted to `localStorage`.

> **Design language** — frosted translucent glass shells · hairline white borders · inset specular highlights · soft multi-layer drop shadows · semi-transparent incoming and outgoing bubbles · floating glass input bar with hold-aware send button · blurred alpine environments · calm typography with tabular numerals · spring-driven micro-interactions.

---

## Screenshots

> Every screenshot below was captured from the live app in this repository — Obsidian Dark, Crystal Light and mobile.

### Desktop workspace

<table>
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="docs/screenshots/hero-light.png" alt="Crystal Light desktop workspace" width="100%" />
      <br />
      <sub><b>Crystal Light</b> — daylight alpine refraction with luminous glass panels</sub>
    </td>
    <td width="50%" align="center" valign="top">
      <img src="docs/screenshots/group-chat-dark.png" alt="Group conversation with code snippets, documents and spoilers" width="100%" />
      <br />
      <sub><b>Rich threads</b> — code blocks, document cards, spoilers &amp; unread dividers</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="docs/screenshots/group-admin.png" alt="Group info drawer with admin roles, join requests and permissions" width="100%" />
      <br />
      <sub><b>Group info</b> — admin roles, join requests, invite links &amp; granular permissions</sub>
    </td>
    <td width="50%" align="center" valign="top">
      <img src="docs/screenshots/profile-settings.png" alt="Profile and Liquid Glass settings modal" width="100%" />
      <br />
      <sub><b>Profile &amp; Liquid Glass</b> — identity, polarity, refraction blur, quick reaction, density</sub>
    </td>
  </tr>
</table>

### Search & message actions

<table>
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="docs/screenshots/search-overlay.png" alt="Global search overlay with highlighted results" width="100%" />
      <br />
      <sub><b>Global search</b> — All / Chats / Groups / Media / Voice / Places with highlighted hits</sub>
    </td>
    <td width="50%" align="center" valign="top">
      <img src="docs/screenshots/in-chat-search.png" alt="In-chat search with match counter and navigation" width="100%" />
      <br />
      <sub><b>In-chat find</b> — match counter, previous / next stepping and smart auto-centering</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center" valign="top">
      <img src="docs/screenshots/message-actions-dark.png" alt="Message actions context menu in Obsidian Dark" width="100%" />
      <br />
      <sub><b>Message actions</b> — quick reactions, reply, pin, forward, vault, copy, select &amp; delete</sub>
    </td>
    <td width="50%" align="center" valign="top">
      <img src="docs/screenshots/message-actions-light.png" alt="Message actions context menu in Crystal Light" width="100%" />
      <br />
      <sub><b>Same menu, Crystal Light</b> — frosted light glass with the same optical rules</sub>
    </td>
  </tr>
</table>

### Composer tools

<table>
  <tr>
    <td width="33%" align="center" valign="top">
      <img src="docs/screenshots/mobile-attach-menu.png" alt="Attachment and studio tools menu" width="100%" />
      <br />
      <sub><b>Attach &amp; studio tools</b> — photos, video notes, polls, documents, music, GIFs, places, contacts</sub>
    </td>
    <td width="33%" align="center" valign="top">
      <img src="docs/screenshots/mobile-send-options.png" alt="Send options popover with silent and scheduled send" width="100%" />
      <br />
      <sub><b>Hold-aware send</b> — send without sound or open scheduling from the send button</sub>
    </td>
    <td width="33%" align="center" valign="top">
      <img src="docs/screenshots/schedule-picker.png" alt="Schedule message picker with quick jumps and date-time steppers" width="100%" />
      <br />
      <sub><b>Schedule message</b> — quick jumps from 10 seconds to a year, or exact date &amp; time</sub>
    </td>
  </tr>
</table>

### Mobile

<table>
  <tr>
    <td width="25%" align="center" valign="top">
      <img src="docs/screenshots/mobile-inbox-dark.png" alt="Mobile inbox in Obsidian Dark" width="100%" />
      <br />
      <sub><b>Inbox</b> — Obsidian Dark</sub>
    </td>
    <td width="25%" align="center" valign="top">
      <img src="docs/screenshots/mobile-inbox-light.png" alt="Mobile inbox in Crystal Light" width="100%" />
      <br />
      <sub><b>Inbox</b> — Crystal Light</sub>
    </td>
    <td width="25%" align="center" valign="top">
      <img src="docs/screenshots/mobile-chat-dark.png" alt="Mobile conversation in Obsidian Dark" width="100%" />
      <br />
      <sub><b>Thread</b> — Obsidian Dark</sub>
    </td>
    <td width="25%" align="center" valign="top">
      <img src="docs/screenshots/mobile-chat-light.png" alt="Mobile conversation in Crystal Light" width="100%" />
      <br />
      <sub><b>Thread</b> — Crystal Light</sub>
    </td>
  </tr>
</table>

---

## Features

### Glass design system

- **Obsidian Dark & Crystal Light** — two complete optical token sets covering shells, floating headers, controls, bubbles, popovers, composer, sliders and scrollbars.
- **Frosted surfaces with specular edges** — layered translucent gradients, inset highlights, hairline white borders and soft drop shadows give every pane a tactile depth.
- **Live refraction control** — the *Refraction Environment* slider (0–100%) drives real backdrop blur across the workspace while slow caustic orbs drift behind the panes.
- **Blurred alpine environments** — midnight alpine for Obsidian Dark and daylight alpine for Crystal Light, rendered behind the glass with the active blur.
- **Tactile motion** — spring popovers, kinetic double-tap reaction bursts, hold rings, typing dots and smooth sheet transitions powered by `motion/react`.
- **Responsive layout** — three-pane workspace on desktop, collapsing into floating glass sheets, drawers and single-pane navigation on tablet and mobile.

### Messaging

- **Direct chats, groups & channels** with filter tabs (All, Unread, Personal, Work, Channels, Pinned, Archived), folders, drafts, unread counters, pinning, muting, archiving and blocking.
- **Expressive message tools** — replies with quoted previews, Markdown formatting (bold, italic, underline, strikethrough, inline code, code blocks, quotes, spoilers, links), editing, forwarding, copy, save to Vault, pinning and delete with a 3-second **Undo** toast.
- **Bulk mode** — select multiple conversations in the sidebar to mark read, archive or mute in one go.
- **Delivery states** — queued, sent, delivered and read receipts; silent sends; auto-delete timers; view-once media.
- **Simulated realtime** — contextual auto-replies, typing indicators, message grouping, date separators, unread dividers and an offline outbox that flushes as soon as the Network Queue is back online.

### Media studio

- **Photo Studio editor** — crop aspect presets, brightness / contrast / grayscale grading, overlay caption text, compressed vs. original quality, and spoiler or 1× view-once flags before sending.
- **In-app viewers** — photo lightbox, circular video note player, document / code / PDF previewer, voice notes with live waveform, and music cards with playback speed plus a persistent mini player.
- **Poll & quiz builder** — open, anonymous, multiple-choice or quiz mode with a marked correct answer and a post-vote explanation.
- **Attachment menu** — photos, studio shots, video notes, polls, documents, music tracks, GIF loops, locations and contact cards.

### Scheduling & composer

- **Hold the send button** — tap to send, hold (or right-click) for *Send without sound*, *Schedule message* and the *Scheduled messages* queue.
- **Precise scheduling** — quick-jump presets (`In 10s`, `In 1m`, `In 5m`, `In 1h`, `Tomorrow 09:00`, `+1 Week`, `+1 Month`, `+1 Year`) or a date picker with hour / minute / second steppers and a live countdown.
- **Queue management** — edit text, change time, reschedule, send now or delete scheduled messages; schedule call events with reminders.
- **Voice notes** — hold to record or tap to lock, live waveform, discard, AI noise-cancellation toggle and a view-once option.
- **Floating glass composer** — multiline input, selection formatting bar, reply / edit banners and an upload queue with pause, resume and cancel.

### Groups, channels & admin

- **Create chats, groups and channels** with a member picker, public / private visibility, invite link and slow mode.
- **Roles & permissions** — owner, admin and member roles with granular rights: change info, delete messages, pin messages, manage calls, invite users and post messages.
- **Governance tools** — join requests with approve / decline / simulate, member promotion and removal, recent admin actions log, channel stats, comments and reactions.

### Search & navigation

- **Global search** across messages, chats, groups, media, voice notes and places with category chips, recent history and highlighted matches.
- **In-chat find** with result counter, previous / next controls and smart scroll-to-match.
- **Pinned messages** — cycling banner, full pinned list and jump-to-message.
- **Contact inspector drawer** — profile, shared media / files / links / voice / GIFs / places, mute, block, add member and admin controls.

### Calls, profile & persistence

- **Simulated audio & video calls** with acoustic ring visuals, timer, mute / camera controls and call event pills recorded in the thread.
- **Profile & Liquid Glass settings** — edit name, role, bio, studio and location; switch theme polarity; tune refraction blur; pick the double-tap reaction; choose list density; simulate offline mode or restore default conversations.
- **Fully client-side** — state is saved under `vesper_liquid_glass_state_v4` in `localStorage`; refresh the page and everything is still there.
- **Typed & tested** — domain model in TypeScript with pure state helpers and 13 unit tests covering messaging, search, polls, scheduling, permissions and moderation logic.

---

## Tech stack

| Layer | Choice |
| --- | --- |
| UI runtime | **React 19** |
| Language | **TypeScript 7** (strict, `tsc --noEmit`) |
| Build tool | **Vite 8** with `@vitejs/plugin-react` |
| Styling | **Tailwind CSS v4** via `@tailwindcss/vite` + custom Liquid Glass token layer in `src/index.css` |
| Motion | **Motion 12** (`motion/react`) |
| Icons | **lucide-react** |
| Audio | **Web Audio API** + `HTMLAudioElement` playback controller |
| State | React hooks + pure helpers in `src/utils/messengerLogic.ts` + `localStorage` |
| Tests | **Node.js test runner** (`node:test`) executed through **tsx** |
| Fonts | Plus Jakarta Sans, DM Sans, JetBrains Mono |

---

## Getting started

**Prerequisites:** Node.js `^20.19.0` or `>=22.12.0` and npm.

```bash
# 1. Clone
git clone https://github.com/shohruhakang89-coder/Chat-Design-Glas.git
cd Chat-Design-Glas

# 2. Install dependencies
npm install

# 3. Start the dev server
npm run dev
```

Open **http://localhost:3000** — no environment variables or API keys are required.

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the Vite dev server on port `3000` (exposed on the local network) |
| `npm run build` | Create a production build in `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Type-check the whole project with `tsc --noEmit` |
| `npm test` | Run the 13 unit tests with `tsx --test` |
| `npm run clean` | Remove `dist/` and the legacy `server.js` |

### Try these first

1. Switch between **Obsidian Dark** and **Crystal Light** with the sun / moon button in the sidebar.
2. Open **Profile & Liquid Glass** from the avatar and drag the **Refraction Environment** slider.
3. Right-click (or long-press) a message bubble to open the glass action menu.
4. Type a draft, then hold (or right-click) the send button to schedule it.
5. Press the **+** button in the sidebar to create a group or broadcast channel.
6. Open the search button to explore global search across every conversation.

---

## Project structure

```text
.
├─ docs/
│  └─ screenshots/               README artwork (captured from the live app)
├─ public/
│  └─ assets/                    static AI Studio artwork
├─ src/
│  ├─ assets/images/             alpine wallpapers & studio photography
│  ├─ components/
│  │  ├─ AudioMiniPlayer.tsx     persistent glass audio player
│  │  ├─ Avatar.tsx              specular orb avatars with presence
│  │  ├─ ContactInspectorDrawer.tsx  profile, shared media, admins & permissions
│  │  ├─ ConversationHeader.tsx  floating header, pinned banner, chat menu
│  │  ├─ CreateEntityModal.tsx   new group / channel builder
│  │  ├─ GlassModals.tsx         new message, lightbox, call screen, forward, delete, profile settings
│  │  ├─ MediaStudioModal.tsx    photo editor, document viewer, video player, stats, comments, pinned, schedule call
│  │  ├─ MessageBubble.tsx       bubbles, attachments, polls, voice notes, reactions
│  │  ├─ MessageComposer.tsx     floating input, attach menu, formatting, polls, voice recording
│  │  ├─ RichMessageText.tsx     inline markdown, code blocks, links & spoilers
│  │  ├─ ScheduledMessagesModal.tsx  schedule picker & queue manager
│  │  ├─ SearchModal.tsx         global search screen
│  │  └─ Sidebar.tsx             folders, filter tabs, conversation list
│  ├─ data/seedData.ts           seeded chats, messages, contacts & contextual replies
│  ├─ types/messenger.ts         typed domain model
│  ├─ utils/
│  │  ├─ audioEngine.ts          Web Audio chimes & playback controller
│  │  ├─ messengerLogic.ts       pure message / conversation / scheduling logic
│  │  └─ messengerLogic.test.ts  13 unit tests
│  ├─ App.tsx                    workspace shell & interaction orchestration
│  ├─ index.css                  Liquid Glass tokens, themes, keyframes & utilities
│  └─ main.tsx                   entry point
├─ index.html
├─ package.json
├─ tsconfig.json
└─ vite.config.ts
```

---

## Quality checks

```bash
npm run lint    # TypeScript type-check — clean
npm run build   # Vite production build — succeeds
npm test        # 13 / 13 node:test cases passing
```

---

## Notes

- This is a **UI/UX showcase**: all conversations, replies, uploads, calls and read receipts are simulated in the browser. Nothing is sent to a server.
- The demo workspace is seeded with studio-flavoured conversations (Claire Vance, Julian Mercer, Liquid Glass Studio, Optical Design Dispatch, Sora Takahashi, Marcus Sterling and Saved Messages). Use **Profile & Liquid Glass → Restore default studio conversations** to reset the data at any time.
- Starter workspace was scaffolded with Google AI Studio Build; the app itself runs on plain Vite and React with no external services.

<div align="center">

**Built by [Dilshodbek Davronov](https://github.com/shohruhakang89-coder)**  
If you like the glass, consider leaving a star.

</div>
