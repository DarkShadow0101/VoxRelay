/**
 * Tracks online users and their active Socket.IO connections.
 * Supports multiple tabs/devices per user (1 UID -> N socket IDs).
 */
class PresenceStore {
  constructor() {
    /** @type {Map<string, Set<string>>} uid -> Set<socketId> */
    this.uidToSockets = new Map();
    /** @type {Map<string, string>} socketId -> uid */
    this.socketToUid = new Map();
  }

  /**
   * Associates a socket with a user UID.
   * Returns true if the user transitioned from offline -> online.
   */
  add(uid, socketId) {
    const cleanUid = String(uid || '').trim();
    if (!cleanUid || !socketId) return false;

    // If this socket was previously registered under another uid, clean up first
    const previousUid = this.socketToUid.get(socketId);
    if (previousUid && previousUid !== cleanUid) {
      this.removeSocket(socketId);
    }

    let sockets = this.uidToSockets.get(cleanUid);
    const wasOffline = !sockets || sockets.size === 0;
    if (!sockets) {
      sockets = new Set();
      this.uidToSockets.set(cleanUid, sockets);
    }

    sockets.add(socketId);
    this.socketToUid.set(socketId, cleanUid);
    return wasOffline;
  }

  /**
   * Removes a socket on disconnect.
   * Returns { uid, wentOffline } if the socket was registered, or null.
   */
  removeSocket(socketId) {
    const uid = this.socketToUid.get(socketId);
    if (!uid) return null;

    this.socketToUid.delete(socketId);
    const sockets = this.uidToSockets.get(uid);
    if (sockets) {
      sockets.delete(socketId);
      if (sockets.size === 0) {
        this.uidToSockets.delete(uid);
        return { uid, wentOffline: true };
      }
    }
    return { uid, wentOffline: false };
  }

  getUid(socketId) {
    return this.socketToUid.get(socketId) || null;
  }

  isOnline(uid) {
    const sockets = this.uidToSockets.get(uid);
    return Boolean(sockets && sockets.size > 0);
  }

  getOnlineUsers() {
    return Array.from(this.uidToSockets.keys());
  }

  getStats() {
    return {
      onlineUsers: this.uidToSockets.size,
      activeSockets: this.socketToUid.size,
    };
  }
}

module.exports = { PresenceStore };
