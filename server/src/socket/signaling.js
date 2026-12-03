const logger = require('../utils/logger');

/**
 * Registers WebRTC signaling and presence event handlers for a connected socket.
 */
function registerSignalingHandlers(io, socket, presence) {
  const joinUidRoom = (rawUid) => {
    const uid = typeof rawUid === 'string' ? rawUid.trim() : String(rawUid?.uid || '').trim();
    if (!uid) {
      socket.emit('signal:error', { code: 'INVALID_UID', message: 'A valid user UID is required.' });
      return;
    }

    // If Firebase auth verified a user on handshake, enforce matching UID
    if (socket.data.user?.uid && socket.data.user.uid !== uid) {
      logger.warn('UID mismatch on room join', {
        socketId: socket.id,
        authUid: socket.data.user.uid,
        requestedUid: uid,
      });
      socket.emit('signal:error', { code: 'UID_MISMATCH', message: 'UID does not match authenticated user.' });
      return;
    }

    socket.join(uid);
    const wentOnline = presence.add(uid, socket.id);
    logger.debug('Socket joined user room', { socketId: socket.id, uid });

    if (wentOnline) {
      socket.broadcast.emit('presence:online', { uid });
    }
  };

  // Primary client event (SignalingListener.jsx)
  socket.on('join-call', (userId) => joinUidRoom(userId));

  // Alternate registration event ({ uid })
  socket.on('register', (payload) => joinUidRoom(payload));

  // Keepalive heartbeat from SignalingListener.jsx
  socket.on('ping-check', () => {
    socket.emit('pong-check', { time: Date.now() });
  });

  // Main WebRTC signaling relay (offer / answer / ice / hangup)
  socket.on('signal', (envelope) => {
    if (!envelope || typeof envelope !== 'object') {
      socket.emit('signal:error', { code: 'INVALID_SIGNAL', message: 'Signal payload must be an object.' });
      return;
    }

    // Mode 1: UID-routed envelope (SignalingListener.jsx / CallUI.jsx)
    if (typeof envelope.to === 'string' && envelope.to.trim()) {
      const targetUid = envelope.to.trim();
      const senderUid = presence.getUid(socket.id) || envelope.from || socket.id;

      if (!presence.isOnline(targetUid)) {
        logger.debug('Target user offline for signal', { to: targetUid, type: envelope.type });
        socket.emit('signal:error', {
          code: 'TARGET_OFFLINE',
          to: targetUid,
          type: envelope.type,
        });
        return;
      }

      const outgoing = {
        ...envelope,
        to: targetUid,
        from: senderUid,
      };

      io.to(targetUid).emit('signal', outgoing);
      logger.debug('Forwarded signal', { type: envelope.type, from: senderUid, to: targetUid });
      return;
    }

    // Mode 2: Socket-ID-routed trickle ICE (useCall.js)
    if (typeof envelope.targetId === 'string' && envelope.targetId.trim()) {
      io.to(envelope.targetId.trim()).emit('signal', {
        from: socket.id,
        data: envelope.data,
      });
      return;
    }

    socket.emit('signal:error', {
      code: 'MISSING_TARGET',
      message: "Signal missing 'to' or 'targetId' field.",
    });
  });

  // Legacy SimplePeer events (useCall.js)
  socket.on('call-user', ({ targetId, signal } = {}) => {
    if (!targetId) return;
    io.to(targetId).emit('incoming-call', { from: socket.id, signal });
  });

  socket.on('answer-call', ({ targetId, signal } = {}) => {
    if (!targetId) return;
    io.to(targetId).emit('call-answered', { from: socket.id, signal });
  });

  socket.on('disconnect', (reason) => {
    const removed = presence.removeSocket(socket.id);
    if (removed) {
      logger.info('User socket disconnected', {
        socketId: socket.id,
        uid: removed.uid,
        wentOffline: removed.wentOffline,
        reason,
      });
      if (removed.wentOffline) {
        io.emit('presence:offline', { uid: removed.uid });
      }
    } else {
      logger.debug('Socket disconnected', { socketId: socket.id, reason });
    }
    io.emit('user-disconnected', socket.id);
  });
}

module.exports = { registerSignalingHandlers };
