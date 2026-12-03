# VoxRelay

**Private real-time chat and peer-to-peer WebRTC voice & video calling — engineered with native `RTCPeerConnection`, a private Socket.IO signaling server, Firebase, and a live theme engine that re-colors the entire UI around your room.**

Built with **React 18** · **Node.js & Express** · **Socket.IO** · **Native WebRTC** · **Firebase (Auth, Firestore, Storage)** · **Tailwind CSS**

---

## Why VoxRelay Hits Different

Most chat clones stop at "send text to Firestore." VoxRelay handles the hard parts directly:

### Direct Peer-to-Peer Voice & Video (No Call SDK Crutches)
- **Built on raw `RTCPeerConnection` ([`CallUI.jsx`](client/src/components/VoiceCall/CallUI.jsx))**: Direct browser-to-browser audio & video with buffered ICE candidate queues (`iceCandidatesQueue`) flushed as soon as remote SDP lands.
- **Simultaneous Call Glare Resolution**: If two users call each other at the exact same millisecond, a deterministic UID tie-breaker (`myUid < otherUid`) automatically yields one side so neither call drops.
- **Hot-Swap Video Mid-Call**: Toggle your camera on or off while already talking—tracks attach/detach live and trigger automatic SDP renegotiation with zero page reloads on hangup.
- **Live Call Context**: Synthesized Web Audio ringtone + Speech caller announcement, pre-answer **Knock Tags** (*Quick question*, *Study check*, *Hang out*), and live floating emoji reactions over the call feed.

### Private Socket.IO Signaling & Multi-Tab Presence (`server/`)
- **Zero-Leak UID-Room Routing ([`signaling.js`](server/src/socket/signaling.js))**: Signals route strictly to `io.to(targetUid)` and emit `TARGET_OFFLINE` back to the caller if the peer isn't online—never broadcasting SDP/ICE payloads globally.
- **Multi-Tab `PresenceStore` ([`presence.js`](server/src/socket/presence.js))**: Bidirectional `uid ↔ Set<socketId>` tracking supports multiple browser tabs per user without false offline flickers.
- **Production Guardrails**: Zod startup env & route validation, `helmet`, strict configurable `cors`, centralized JSON error handling, optional Firebase ID token verification on both HTTP (`Authorization: Bearer`) and Socket.IO handshakes (`REQUIRE_AUTH`), and automated `node:test` integration coverage.

### Dynamic Theme & Backdrop Color Extraction
- **Full-App Live Re-Skinning ([`sceneThemes.js`](client/src/utils/sceneThemes.js))**: Pick from 6 widescreen (`1280×720`) illustrated worlds—every panel, chat bubble, border, button, and overlay updates across both **Light** and **Dark** modes.
- **Upload Any Wallpaper → Auto-Generated UI Palette**: An offscreen `<canvas>` sampler (`extractPaletteFromImage`) reads dominant mid-luminance colors and average tones from uploaded wallpapers and rewrites CSS variables on the fly.
- **Shared Backdrop Sync**: Lock a conversation's theme between both users in real time via Firestore so both sides hang out in the same atmosphere.

### Real-Time Chat Beyond Plain Text
- **15-Second Burn Whispers**: Send tap-to-peek hidden messages that trigger a live 15s countdown once opened before wiping cleanly.
- **Voice Notes + Instant Speech Transcripts**: Record `audio/webm` clips via `MediaRecorder` alongside live Web Speech API (`SpeechRecognition`) collapsible transcripts.
- **Delivery Vibes & Focus Mode**: Mark messages **Normal**, **Gentle**, or **Urgent Ping**, filter chats cleanly, and toggle Focus Mode from your header.
- **Complete Toolkit**: Client-side AES encryption (`crypto-js`), expressive SVG companion avatars with live moods ([`MoodAvatar.jsx`](client/src/components/MoodAvatar.jsx)), disappearing message timers (`24h` / `7d`), sender-controlled `allowDownload` & `allowForward` permissions, inline replies, emoji reactions, Thread Catch-Up summaries, JSON chat export, and custom in-app modals.

---

## Architecture

```text
React 18 Client (client/ · Vercel)
  ├── Chat, Profiles, Media, Sync ──► Firebase (Auth / Cloud Firestore / Cloud Storage)
  ├── Call Signaling (WebSocket)  ──► Node.js + Express + Socket.IO (server/ · Render)
  └── Audio & Video Streams       ──► Direct P2P WebRTC (RTCPeerConnection + STUN)
```

---

## Project Layout

```text
VoxRelay/
├── package.json                       # Workspace scripts: dev, server, client, build, test:server
├── firebase.json & storage.rules      # Firebase Storage security configuration
├── DEPLOYMENT.md & PROJECT_HANDOFF.md # Setup, deployment & developer handoff docs
├── server/
│   ├── .env.example                   # Backend env config template
│   ├── tests/server.test.js           # Automated HTTP + Socket.IO integration tests
│   └── src/
│       ├── server.js                  # Entry point + graceful SIGINT/SIGTERM shutdown
│       ├── app.js                     # Express middleware stack (Helmet, CORS, Morgan, JSON)
│       ├── config/                    # Zod env validator + Firebase Admin SDK init
│       ├── middleware/                # Auth guard, Zod validation, error handlers
│       ├── routes/                    # /health, /api/health, /api/users/*
│       └── socket/                    # Socket.IO handshake auth, PresenceStore, signaling
└── client/
    ├── public/themes/                 # Widescreen scenic wallpapers (bg-*.jpg)
    └── src/
        ├── App.js & firebase.js       # Routing (/login, /dashboard) + Firebase SDK
        ├── contexts/AuthContext.js    # Email/password auth + mandatory email verification
        ├── utils/sceneThemes.js       # Theme token maps, blend modes & canvas color extractor
        └── components/
            ├── LoginPage.js           # Split auth flow, 14-char passphrase meter, Canvas CAPTCHA
            ├── Dashboard.js           # Main workspace, Whispers, Voice Notes, Modals & Chat
            ├── MoodAvatar.jsx         # Deterministic SVG avatars & live mood badges
            ├── SignalingListener.jsx  # Global Socket.IO singleton + keepalive ping
            └── VoiceCall/CallUI.jsx   # WebRTC state machine, glare tie-breaker & call HUD
```

---

## Run Locally

```bash
# 1. Clone & install all workspace dependencies
git clone https://github.com/DarkShadow0101/VoxRelay.git
cd VoxRelay
npm run install-all

# 2. Configure backend env (works out of the box locally with REQUIRE_AUTH=false)
cp server/.env.example server/.env

# 3. Start Express/Socket.IO (:5000) + React (:3000) together
npm run dev
```

### Tests & Production Build
```bash
npm run test:server   # Runs node --test integration suite (HTTP + Socket.IO signaling)
npm run build         # Builds production React bundle in client/build/
```

---

## Backend API & Socket Events

### REST
- `GET /health` & `GET /api/health` — Uptime, Firebase Admin status, online user & socket counts
- `GET /api/users/me` — Verified Firebase user from `Authorization: Bearer <token>`
- `GET /api/users/online` — Connected signaling UIDs
- `GET /api/users/:uid/status` — `{ ok, uid, online }`

### Socket.IO
- **Emit**: `join-call` (`uid`), `register` (`{ uid }`), `ping-check`, `signal` (`{ to, from, type, payload, encrypted }`)
- **Listen**: `signal`, `signal:error` (`TARGET_OFFLINE`, `MISSING_TARGET`, `UID_MISMATCH`), `pong-check`, `presence:online`, `presence:offline`

---

## Deployment (Vercel + Render + Firebase)

| Part | Platform | Root Directory | Commands | Required Env |
| :--- | :--- | :--- | :--- | :--- |
| **Frontend** | Vercel | `client` | Build: `npm run build` · Out: `build` | `REACT_APP_SIGNAL_URL=https://<render-app>.onrender.com` |
| **Signaling API** | Render | `server` | Build: `npm install` · Start: `npm start` | `NODE_ENV=production`, `CORS_ORIGIN=https://<vercel-app>.vercel.app` |
| **Auth / DB / Files** | Firebase | — | Add Vercel domain under Auth → Authorized domains | Firebase project configured in `client/src/firebase.js` |

---

Built by **[DarkShadow0101](https://github.com/DarkShadow0101)** · MIT License
