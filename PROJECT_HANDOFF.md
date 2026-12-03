# VoxRelay — Project Handoff & Engineering Reference

This document summarizes the **VoxRelay** full-stack application (`https://github.com/DarkShadow0101/VoxRelay`), covering the refactored backend, the scene-adaptive Neo-Brutalist frontend, local setup/verification commands, and known production-hardening items.

---

## 1. Repository Structure

```text
VoxRelay--main/
├── package.json                         # Root workspace scripts (dev, server, client, build, test:server, install-all)
├── firebase.json                        # Points Firebase Storage rules to storage.rules
├── storage.rules                        # Firebase Storage security rules
├── README.md                            # GitHub & local project documentation
├── DEPLOYMENT.md                        # Vercel & Firebase setup guide
├── PROJECT_HANDOFF.md                   # Current architecture & handoff summary
├── notes/                               # Local-only engineering notes (excluded via .git/info/exclude; NOT pushed)
├── server/                              # Modular Node.js + Express + Socket.IO backend
│   ├── .env.example                     # Backend environment variable template
│   ├── package.json                     # Server dependencies & scripts (dev, start, test)
│   ├── README.md                        # Backend-focused API & socket guide
│   ├── src/
│   │   ├── server.js                    # Boots Firebase Admin, HTTP + Socket.IO server, graceful shutdown
│   │   ├── app.js                       # Helmet, CORS, Morgan, JSON body limit, routes, 404/error handlers
│   │   ├── config/
│   │   │   ├── env.js                   # Zod-validated environment configuration
│   │   │   └── firebase.js              # Optional Firebase Admin SDK init & ID token verification
│   │   ├── middleware/
│   │   │   ├── auth.js                  # Firebase Bearer token verification (optional or strict via REQUIRE_AUTH)
│   │   │   ├── errorHandler.js          # AppError, 404 handler, centralized JSON error response
│   │   │   └── validate.js              # Zod schema validator for body/query/params
│   │   ├── routes/
│   │   │   ├── index.js                 # Mounts /api/* routers
│   │   │   ├── health.routes.js         # GET /health & GET /api/health
│   │   │   └── users.routes.js          # GET /api/users/me, /online, /:uid/status
│   │   ├── socket/
│   │   │   ├── index.js                 # Socket.IO server + optional handshake Firebase token auth
│   │   │   ├── presence.js              # PresenceStore (tracks 1 UID -> multiple sockets/tabs)
│   │   │   └── signaling.js             # Private UID-room signal relay, ping-check, legacy SimplePeer support
│   │   └── utils/logger.js              # Timestamped structured logger
│   └── tests/server.test.js             # Automated HTTP + Socket.IO integration tests (node:test)
└── client/                              # React 18 + CRACO + Tailwind + Firebase + WebRTC frontend
    ├── public/
    │   ├── index.html                   # Plus Jakarta Sans & JetBrains Mono fonts, VoxRelay metadata
    │   └── themes/                      # 6 horizontal 1280x720 scenic artworks (bg-*.jpg)
    ├── src/
    │   ├── index.css                    # CSS custom properties, Neo-Brutalist frames/buttons, scenic blend scrim
    │   ├── App.js                       # Routes (/login, /dashboard protected via PrivateRoute)
    │   ├── firebase.js                  # Firebase client SDK config (Auth, Firestore, Storage)
    │   ├── contexts/AuthContext.js      # Signup, login, mandatory email verification, logout
    │   ├── utils/sceneThemes.js         # 6 Light/Dark scene palettes, blend modes, Canvas color extractor
    │   └── components/
    │       ├── LoginPage.js             # Split scenic login/signup/reset UI, 14-char meter, Canvas CAPTCHA
    │       ├── Dashboard.js             # Encrypted chat, Whispers, voice transcripts, Thread Catch-Up, in-app modals
    │       ├── MoodAvatar.jsx           # Cartoon mood SVG faces + deterministic per-user ContactAvatar badges
    │       ├── SignalingListener.jsx    # Global window.__SIGNAL_SOCKET__ singleton + 10s ping-check heartbeat
    │       └── VoiceCall/CallUI.jsx     # Native WebRTC calls, glare tie-breaker, video renegotiation, reactions
    └── signaling-server/                # Legacy unused directory inside client/
```

---

## 2. How to Run, Test & Build

```bash
# Install root + server + client dependencies
npm run install-all

# Run backend (http://localhost:5000) and React dev server (http://localhost:3000) together
npm run dev

# Run backend HTTP + Socket.IO integration tests (node --test)
npm run test:server

# Build React production bundle
npm run build
```

---

## 3. Environment & Deployment Configuration

### Backend (`server/.env`)
Template in `server/.env.example`:
- `PORT=5000`
- `NODE_ENV=development`
- `CORS_ORIGIN=http://localhost:3000` *(set to Vercel URL in production on Render)*
- `FIREBASE_SERVICE_ACCOUNT_PATH=` or `FIREBASE_SERVICE_ACCOUNT_JSON=`
- `FIREBASE_PROJECT_ID=`
- `REQUIRE_AUTH=false` *(set `true` once client passes ID token in Socket handshake)*

### Frontend (Vercel / `client/.env`)
- `REACT_APP_SIGNAL_URL=https://<your-render-service>.onrender.com` *(defaults to `http://localhost:5000` in `Dashboard.js`)*

---

## 4. API & Socket.IO Contract

- **REST**:
  - `GET /health` & `GET /api/health`
  - `GET /api/users/me`
  - `GET /api/users/online`
  - `GET /api/users/:uid/status`
- **Socket.IO**:
  - Client → Server: `join-call` (`uid`), `register` (`{ uid }`), `ping-check`, `signal` (`{ to, from, type, payload, encrypted }`), plus legacy `call-user` / `answer-call`.
  - Server → Client: `signal`, `signal:error` (`TARGET_OFFLINE`, `MISSING_TARGET`, `INVALID_UID`, `UID_MISMATCH`), `pong-check`, `presence:online`, `presence:offline`.

---

## 5. Known Hardening & Engineering Next Steps

*(Full code-verified audit kept locally in `notes/VOXRELAY_ENGINEER_ANALYSIS_AND_PROMPT.md`)*:
1. **Express static path (`server/src/app.js#L40`)**: Update `../../client/build` to `../../../client/build` so Express serves the sibling `client/build` directory in single-host deployments.
2. **Auth handshake token**: Pass `auth: { token: await currentUser.getIdToken() }` in `SignalingListener.jsx` before enabling `REQUIRE_AUTH=true`.
3. **Live online presence sync**: Wire `Dashboard.js` (`ONLINE` filter & online dot) to backend `presence:online` / `presence:offline` events and `/api/users/online` (currently checks Firestore `user.isOnline`).
4. **Firebase rules & encryption**: Tighten `storage.rules` (remove `allow read: if true` and align `uploads/chat/`, `profile-pictures/`, `wallpapers/` rules), add `firestore.rules`, configure a TURN server for symmetric NAT WebRTC fallback, and upgrade deterministic `SHA256` keys to ECDH/`tweetnacl` key exchange.
5. **Client performance cleanup**: Hold `users` in a ref inside `handleIncomingCall` so `SignalingListener` doesn't re-register on user doc updates, paginate Firestore messages (`limitToLast`), revoke `URL.createObjectURL` previews, and remove unused legacy files (`hooks/useCall.js`, `client/signaling-server/`, `AnimatedBackground.js`, `FileUploadTest.jsx`, `utils/storageService.js`).
