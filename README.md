<div align="center">

# VoxRelay

**Scene-Adaptive Encrypted Chat & Peer-to-Peer WebRTC Voice/Video Calling**

A full-stack real-time communication platform pairing **Firebase Auth, Firestore & Cloud Storage** with a modular **Node.js + Express + Socket.IO** WebRTC signaling backend and an expressive **Neo-Brutalist cartoon UI** whose palette dynamically adapts to widescreen backdrops and custom wallpapers.

[![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-Express%204-339933?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org/)
[![Socket.IO](https://img.shields.io/badge/Socket.IO-4.8-010101?style=for-the-badge&logo=socket.io&logoColor=white)](https://socket.io/)
[![WebRTC](https://img.shields.io/badge/WebRTC-P2P%20Audio%20%26%20Video-FF6F00?style=for-the-badge&logo=webrtc&logoColor=white)](https://webrtc.org/)
[![Firebase](https://img.shields.io/badge/Firebase-Auth%20%7C%20Firestore%20%7C%20Storage-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)](https://firebase.google.com/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.3-38BDF8?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)

</div>

---

## Highlights & Standout Features

### 🎨 Scene-Adaptive Neo-Brutalist UI
- **Full-App Dynamic Theming (`client/src/utils/sceneThemes.js`)**: Choose from **6 widescreen (`1280×720`) scenic worlds** (*Sunset Shrine*, *Hollow Night*, *Campfire Night*, *Subway Night*, *Sunset Trail*, *Sky Meadow*)—switching scenes re-themes shells, panels, chat bubbles, buttons, borders, and scrims across **both Light and Dark modes**.
- **Custom Wallpaper Palette Extraction**: Upload any custom chat background and VoxRelay samples pixels on an offscreen `<canvas>` (`extractPaletteFromImage`) to automatically synthesize matching button accents, outgoing bubble tints, and backdrop scrims.
- **Adjustable Scrim Blend Modes**: Cycle **Soft**, **Clear**, and **Subtle** edge-gradient overlays to keep artwork vibrant without sacrificing message readability.
- **Shared Backdrop Sync**: Toggle **Sync Backdrop** per conversation (`chats/{chatRoomId}.sharedBackdrop`) so both participants share the same live room atmosphere.

### 😄 Expressive Identity & Chat Intelligence
- **Cartoon Mood Avatars (`client/src/components/MoodAvatar.jsx`)**: Pick from 6 live moods (**Chill**, **Hyped**, **Focused**, **Gamer**, **Sleepy**, **Cozy**) alongside deterministic per-user SVG companion accessories (*antenna, ears, cap, horns, headphones, sprout*) and status badges.
- **15-Second Auto-Burn Whispers**: Send tap-to-peek hidden messages that trigger a live 15-second self-destruct timer once revealed.
- **Voice Notes + Live Speech Transcripts**: Record `audio/webm` voice clips via `MediaRecorder` while Web Speech API (`SpeechRecognition`) captures an optional collapsible transcript alongside the audio player.
- **Delivery Vibes & Focus Mode**: Tag messages as **Normal**, **Gentle**, or **Urgent Ping**, and flip **Focus Mode** on your header badge.
- **Full Rich Chat Toolkit**: Client-side AES message/filename/transcript encryption (`crypto-js`), inline replies, quick emoji reactions, message forwarding & file downloads gated by sender-controlled `allowForward` / `allowDownload` permissions, disappearing message timers (`Off` / `24h` / `7d`), **Thread Catch-Up** summary card, image lightbox, in-app modals (zero native `alert`/`confirm`), and **JSON Chat Export**.

### 📞 Peer-to-Peer WebRTC Audio & Video Calls
- **Native `RTCPeerConnection` Calling (`CallUI.jsx` + `SignalingListener.jsx`)**: Direct peer-to-peer audio and video streaming coordinated over a singleton Socket.IO connection with 10s keepalive heartbeats.
- **Call Glare Tie-Breaker & ICE Buffering**: Deterministic UID tie-breaking (`myUid < otherUid`) resolves simultaneous call offers without dropped handshakes, paired with an ICE candidate queue flushed once remote SDP is applied.
- **Mid-Call Camera Toggle (Live Renegotiation)**: Turn video on or off anytime during an active voice call—tracks are added/removed dynamically with automatic SDP renegotiation and zero page reload on hangup.
- **Playful Call Micro-Interactions**: Synthesized Web Audio dual-tone ringtone + Speech Synthesis caller announcement, pre-answer **Knock Tags** (`Quick question`, `Study check`, `Hang out`), and live floating **Call Reactions** (`🔥`, `👏`, `😂`).

### 🛡️ Hardened Modular Backend (`server/src/`)
- **Clean Layered Express + Socket.IO Architecture**: Separated config, middleware, REST routers, and Socket.IO signaling modules.
- **Zod Validation & Security Middleware**: Startup environment validation (`server/src/config/env.js`), `helmet` security headers, configurable multi-origin `cors`, request parameter validation, and structured logging.
- **Private UID-Room Signaling + PresenceStore**: Supports multiple concurrent tabs/sockets per user (`uid -> Set<socketId>`), emits `TARGET_OFFLINE` errors back to senders instead of leaking signals globally, and optionally verifies Firebase ID tokens on both HTTP (`Authorization: Bearer`) and Socket.IO handshake (`auth.token`) when `REQUIRE_AUTH=true`.
- **Automated Integration Tests**: Built-in `node:test` + `socket.io-client` test suite covering `/health`, `/api/users/*`, `join-call`, `ping-check`, private signal routing, broadcast isolation, and offline target handling.

---

## Architecture Overview

```text
┌──────────────────────────────┐        HTTPS / WebSocket        ┌────────────────────────────────┐
│       React 18 Client        │ ──────────────────────────────► │   Node.js + Express + Socket   │
│   (client/src/ · Vercel)     │   join-call, ping-check, signal │        (server/src/ · Render)  │
└──────────────┬───────────────┘ ◄────────────────────────────── └────────────────┬───────────────┘
               │                                                                  │
               │ Firebase Auth, Firestore (realtime), Cloud Storage               │ Optional Firebase Admin
               ▼                                                                  ▼ Verify ID Tokens
┌─────────────────────────────────────────────────────────────────────────────────────────────────┐
│                                   Firebase Project (Auth / Firestore / Storage)                 │
└─────────────────────────────────────────────────────────────────────────────────────────────────┘
               ▲
               │ Direct P2P Audio / Video Media Streams (WebRTC RTCPeerConnection + STUN)
               ▼
        Peer Browser Client
```

---

## Project Structure

```text
VoxRelay--main/
├── package.json                       # Root workspace scripts (dev, server, client, build, test:server)
├── firebase.json                      # Firebase Storage rules configuration
├── storage.rules                      # Cloud Storage security rules
├── DEPLOYMENT.md                      # Vercel & Firebase deployment guide
├── PROJECT_HANDOFF.md                 # Developer & architecture handoff guide
├── server/
│   ├── .env.example                   # Backend environment variables template
│   ├── README.md                      # Backend API & Socket.IO reference
│   ├── tests/server.test.js           # Automated HTTP & Socket.IO integration tests
│   └── src/
│       ├── server.js                  # Entry point + graceful SIGINT/SIGTERM shutdown
│       ├── app.js                     # Express app, Helmet, CORS, Morgan, routes, error handlers
│       ├── config/                    # Zod env validation + Firebase Admin SDK loader
│       ├── middleware/                # Auth (optional/strict), Zod validate, errorHandler
│       ├── routes/                    # /health, /api/health, /api/users/*
│       ├── socket/                    # Socket.IO auth middleware, PresenceStore, signaling handlers
│       └── utils/logger.js            # Structured timestamped logger
└── client/
    ├── public/themes/                 # 6 widescreen 1280x720 scenic backdrops (bg-*.jpg)
    └── src/
        ├── App.js                     # React Router (/login, /dashboard protected route)
        ├── firebase.js                # Firebase Auth, Firestore & Storage setup
        ├── contexts/AuthContext.js    # Email/password auth + email verification enforcement
        ├── utils/sceneThemes.js       # Scene palettes (Light/Dark), blend modes, Canvas extractor
        └── components/
            ├── LoginPage.js           # Split scenic login/signup + 14-char meter + Canvas CAPTCHA
            ├── Dashboard.js           # Real-time chat workspace, Whispers, Voice Notes, Catch-Up UI
            ├── MoodAvatar.jsx         # SVG cartoon avatars + deterministic accessory badges
            ├── SignalingListener.jsx  # Global Socket.IO singleton + keepalive heartbeat
            └── VoiceCall/CallUI.jsx   # WebRTC audio/video modal, glare tie-breaker, reactions
```

---

## Quick Start

### Prerequisites
- **Node.js** v18+ (tested with Node's built-in `node --test` runner)
- **Firebase Project** with Email/Password Auth, Firestore, and Storage enabled

### 1. Clone & Install Dependencies
```bash
git clone https://github.com/DarkShadow0101/VoxRelay.git
cd VoxRelay
npm run install-all
```

### 2. Configure Environment Variables
Copy the backend template and configure `server/.env` (local development runs out of the box with `REQUIRE_AUTH=false`):
```bash
cp server/.env.example server/.env
```
Key variables in `server/.env`:
- `PORT=5000`
- `CORS_ORIGIN=http://localhost:3000` *(comma-separated origins for production)*
- `REQUIRE_AUTH=false` *(set `true` with Firebase Admin credentials in production)*
- `FIREBASE_SERVICE_ACCOUNT_PATH=` or `FIREBASE_SERVICE_ACCOUNT_JSON=`

### 3. Run Locally
```bash
# Run both Express/Socket.IO server (port 5000) and React client (port 3000)
npm run dev
```

### 4. Test & Build
```bash
# Run automated backend HTTP & Socket.IO tests
npm run test:server

# Build React frontend for production
npm run build
```

---

## Backend API & Socket.IO Reference

### REST Endpoints
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/health` & `/api/health` | Service status, uptime, Firebase readiness, online user & active socket counts |
| `GET` | `/api/users/me` | Returns verified Firebase user from `Authorization: Bearer <token>` |
| `GET` | `/api/users/online` | Lists currently connected signaling UIDs |
| `GET` | `/api/users/:uid/status` | Checks live signaling reachability (`{ ok, uid, online }`) |

### Socket.IO Events
- **Client → Server**:
  - `join-call` (`uid`) / `register` (`{ uid }`) — Register socket in UID room & update `PresenceStore`
  - `ping-check` — Heartbeat keepalive (`→ pong-check`)
  - `signal` (`{ to, from, type, payload, encrypted }`) — Private WebRTC `offer`, `answer`, `ice`, `hangup`, `reaction`, `call-reason` relay
- **Server → Client**:
  - `signal` — Relayed signaling envelope from peer
  - `signal:error` — `TARGET_OFFLINE`, `MISSING_TARGET`, `INVALID_UID`, `UID_MISMATCH`
  - `presence:online` / `presence:offline` — Broadcast when a user connects their first socket or closes their last

---

## Deployment (Vercel + Render + Firebase)

1. **Backend on Render**:
   - **Root Directory**: `server` · **Build**: `npm install` · **Start**: `npm start`
   - Set `NODE_ENV=production` and `CORS_ORIGIN=https://<your-vercel-app>.vercel.app`.
2. **Frontend on Vercel**:
   - **Root Directory**: `client` · **Build**: `npm run build` · **Output**: `build`
   - Set `REACT_APP_SIGNAL_URL=https://<your-render-service>.onrender.com`.
3. **Firebase Console**:
   - Add your deployed Vercel domain under **Authentication → Settings → Authorized domains**.

---

## License

MIT — built by [DarkShadow0101](https://github.com/DarkShadow0101).
