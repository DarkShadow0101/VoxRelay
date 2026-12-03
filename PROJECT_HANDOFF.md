# VoxRelay — Project Handoff & Complete Reference

This document summarizes the **VoxRelay** full-stack application (`C:\Users\punit\OneDrive\Desktop\VoxRelay--main`), including what was built/upgraded, how the backend and frontend are structured, how to run and test everything, and how to continue UI customization.

---

## 1. Project Structure

```text
VoxRelay--main/
├── .agent/skills/                 # Installed impeccable skill
├── .agents/skills/                # Installed antislop* (16 skills) + design-taste-frontend + impeccable
├── package.json                   # Root workspace scripts (dev, server, client, build, test:server, install-all)
├── firebase.json                  # Firebase storage rules pointer ("storage.rules")
├── storage.rules                  # Firebase Storage access rules
├── server/                        # Modular Node.js + Express + Socket.IO backend
│   ├── .env.example               # Backend environment variable template
│   ├── package.json               # Server dependencies & scripts (dev, start, test)
│   ├── README.md                  # Detailed backend guide
│   ├── src/
│   │   ├── server.js              # Entry point: Firebase init, HTTP + Socket.IO boot, graceful shutdown
│   │   ├── app.js                 # Express app (helmet, cors, morgan, JSON, routes, static build, 404/error handler)
│   │   ├── config/
│   │   │   ├── env.js             # Zod-validated env config
│   │   │   └── firebase.js        # Optional Firebase Admin SDK init & ID token verification
│   │   ├── middleware/
│   │   │   ├── auth.js            # Firebase Bearer token verification (optional or strict via REQUIRE_AUTH)
│   │   │   ├── errorHandler.js    # AppError, 404 handler, centralized JSON error handler
│   │   │   └── validate.js        # Zod request validation helper
│   │   ├── routes/
│   │   │   ├── index.js           # Mounts /api/* routers
│   │   │   ├── health.routes.js   # GET /health & GET /api/health
│   │   │   └── users.routes.js    # GET /api/users/me, /online, /:uid/status
│   │   ├── socket/
│   │   │   ├── index.js           # Socket.IO server + optional handshake token auth
│   │   │   ├── presence.js        # PresenceStore (1 UID -> multiple sockets/tabs)
│   │   │   └── signaling.js       # WebRTC signaling relay (join-call, register, signal, ping-check)
│   │   └── utils/
│   │       └── logger.js          # Timestamped structured logger
│   └── tests/
│       └── server.test.js         # Automated HTTP + Socket.IO integration tests (node:test)
└── client/                        # React + Tailwind + Craco + Firebase + WebRTC frontend
    ├── public/index.html          # VoxRelay title, Plus Jakarta Sans & JetBrains Mono fonts
    ├── src/
    │   ├── index.css              # Obsidian Slate & Emerald CSS variables + custom scrollbars
    │   ├── App.js                 # Routes (/login, /dashboard)
    │   ├── firebase.js            # Firebase client SDK config (Auth, Firestore, Storage)
    │   ├── contexts/AuthContext.js
    │   ├── components/
    │   │   ├── LoginPage.js       # Segmented Sign In / Create Account, 14-char password meter, dark CAPTCHA
    │   │   ├── Dashboard.js       # Encrypted chat, file sharing, voice notes, disappearing messages, Relay status pill
    │   │   ├── SignalingListener.jsx # Global Socket.IO listener (join-call, ping-check, signal)
    │   │   └── VoiceCall/CallUI.jsx  # WebRTC audio/video call overlay
    │   └── hooks/useCall.js
    └── signaling-server/          # Legacy unused copy inside client/ (can be removed when cleaning client/)
```

---

## 2. How to Run & Test

### Install all dependencies
```bash
npm run install-all
```

### Run Backend + Frontend together
```bash
npm run dev
```
- **Backend**: `http://localhost:5000`
- **Frontend**: `http://localhost:3000`

### Run Backend Tests
```bash
npm run test:server
```
*(Runs `node --test tests/*.test.js` in `server/` — verifies `/health`, `/api/health`, `/api/users/*`, `404` handling, `join-call` presence, `ping-check` → `pong-check`, private `signal` routing, and `TARGET_OFFLINE` `signal:error`.)*

### Build Frontend for Production
```bash
npm run build
```

---

## 3. Environment Variables (`server/.env`)

Copy `server/.env.example` to `server/.env` and configure as needed:
- `PORT=5000`
- `NODE_ENV=development`
- `CORS_ORIGIN=http://localhost:3000` (comma-separated origins for production)
- `FIREBASE_SERVICE_ACCOUNT_PATH=` or `FIREBASE_SERVICE_ACCOUNT_JSON=`
- `FIREBASE_PROJECT_ID=`
- `REQUIRE_AUTH=false` (set to `true` in production once Firebase Admin credentials are configured)

---

## 4. Backend API & Socket.IO Contract

### REST Endpoints
- `GET /health` and `GET /api/health` — Server status, uptime, Firebase readiness, online user & socket counts.
- `GET /api/users/me` — Returns verified Firebase user from `Authorization: Bearer <token>`.
- `GET /api/users/online` — Lists currently connected UIDs.
- `GET /api/users/:uid/status` — Checks `{ ok, uid, online }` for a specific UID.

### Socket.IO Events
- **Client → Server**: `join-call` (`uid`), `register` (`{ uid }`), `ping-check`, `signal` (`{ to, from, type, payload, encrypted }`), `call-user`, `answer-call`.
- **Server → Client**: `signal`, `signal:error` (`TARGET_OFFLINE` / `MISSING_TARGET` / `UID_MISMATCH`), `pong-check`, `presence:online`, `presence:offline`.

---

## 5. Next Steps for Your New Session

1. **UI Overhaul**: Paste a screenshot, Dribbble/Figma link, or app reference (e.g. Discord, Telegram Web, Linear) and ask to redesign `client/src/components/LoginPage.js`, `Dashboard.js`, and `CallUI.jsx` using the installed `antislop`, `design-taste-frontend`, and `impeccable` skills in `.agents/skills/`.
2. **Production Hardening**: Set `REQUIRE_AUTH=true`, add your Firebase service account in `server/.env`, and lock `CORS_ORIGIN` to your deployed frontend URL.
