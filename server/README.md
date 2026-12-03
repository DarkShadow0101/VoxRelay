# VoxRelay Backend (`server/`)

A clean, modular **Node.js + Express + Socket.IO** backend for VoxRelay's REST endpoints, user presence tracking, and WebRTC voice-call signaling.

---

## 📁 Folder Structure

```text
server/
├── .env.example                 # Template for backend environment variables
├── package.json                 # Server dependencies and scripts (dev, start, test)
├── src/
│   ├── server.js                # Entry point: boots Firebase, Express, Socket.IO, and graceful shutdown
│   ├── app.js                   # Express middleware (Helmet, CORS, Morgan, JSON, routes, error handler)
│   ├── config/
│   │   ├── env.js               # Zod-validated environment configuration
│   │   └── firebase.js          # Optional Firebase Admin initialization & ID token verification
│   ├── middleware/
│   │   ├── auth.js              # Firebase Bearer token verification (optional or strict via REQUIRE_AUTH)
│   │   ├── errorHandler.js      # AppError class, 404 handler, and centralized JSON error handler
│   │   └── validate.js          # Zod request validation middleware (body, query, params)
│   ├── routes/
│   │   ├── index.js             # Mounts /api/* routers
│   │   ├── health.routes.js     # GET /health and GET /api/health
│   │   └── users.routes.js      # GET /api/users/me, /online, /:uid/status
│   ├── socket/
│   │   ├── index.js             # Socket.IO server setup + optional handshake token auth
│   │   ├── presence.js          # PresenceStore (tracks 1 UID -> multiple sockets/tabs)
│   │   └── signaling.js         # WebRTC signaling relay (join-call, register, signal, ping-check)
│   └── utils/
│       └── logger.js            # Timestamped structured logger
└── tests/
    └── server.test.js           # Automated HTTP + Socket.IO integration tests (node:test)
```

---

## 🚀 Quick Start

```bash
# 1. Install server dependencies
cd server
npm install

# 2. (Optional) Copy env template and configure
cp .env.example .env

# 3. Run in development (auto-reloads with nodemon)
npm run dev

# 4. Run automated tests
npm test
```

From the **root** folder (`VoxRelay--main/`), you can also run:
- `npm run server` — starts the backend in dev mode
- `npm run test:server` — runs backend tests
- `npm run dev` — starts both backend and frontend together

---

## 🌐 REST API Endpoints

| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/health` | Server health, uptime, Firebase status, online user & socket counts |
| `GET` | `/api/health` | Same health payload under `/api` |
| `GET` | `/api/users/me` | Returns verified Firebase user info (if `Authorization: Bearer <token>` is sent) |
| `GET` | `/api/users/online` | Lists currently connected user UIDs |
| `GET` | `/api/users/:uid/status` | Checks if a specific `uid` is online (`{ ok, uid, online }`) |

---

## 🔌 Socket.IO Events

### Client → Server
- **`join-call`** (`uid: string`) or **`register`** (`{ uid }`): Registers the socket in the user's UID room and marks them online.
- **`ping-check`**: Heartbeat keepalive; server responds with `pong-check` (`{ time }`).
- **`signal`** (`{ to, from, type, payload, encrypted }`): Relays WebRTC `offer`, `answer`, `ice`, or `hangup` privately to the target user's room (`to`). Never broadcasts to unrelated users.
- **`call-user` / `answer-call`**: Legacy `SimplePeer` socket-ID signaling support.

### Server → Client
- **`signal`**: Relayed signaling envelope from peer.
- **`signal:error`**: Emitted back to sender if `to` is missing (`MISSING_TARGET`), offline (`TARGET_OFFLINE`), or UID mismatches auth (`UID_MISMATCH`).
- **`pong-check`**: Response to `ping-check`.
- **`presence:online` / `presence:offline`**: Broadcast when a user's first socket connects or last socket disconnects.

---

## 🛠️ How to Extend the Backend

1. **Add a new API feature** (e.g., `/api/calls` call history):
   - Create `src/routes/calls.routes.js` with `validate(...)` and `authenticate(...)`.
   - Mount it in `src/routes/index.js`.
2. **Enforce strict Firebase Auth in production**:
   - Set `REQUIRE_AUTH=true` and provide `FIREBASE_SERVICE_ACCOUNT_PATH` (or `FIREBASE_SERVICE_ACCOUNT_JSON`) in `server/.env`.
   - Set `CORS_ORIGIN=https://your-frontend-domain.com`.
