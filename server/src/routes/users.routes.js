const { Router } = require('express');
const { z } = require('zod');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

const uidParamSchema = z.object({
  uid: z.string().trim().min(1, 'uid is required').max(128),
});

function createUsersRouter({ presence }) {
  const router = Router();

  // Returns the authenticated user from Firebase ID token (or null if auth is optional & omitted)
  router.get('/me', authenticate(), (req, res) => {
    res.json({
      ok: true,
      user: req.user,
    });
  });

  // Returns list of currently connected user IDs on the signaling server
  router.get('/online', authenticate(), (req, res) => {
    const onlineUids = presence ? presence.getOnlineUsers() : [];
    res.json({
      ok: true,
      count: onlineUids.length,
      users: onlineUids,
    });
  });

  // Checks if a specific user UID is currently online & reachable for a call
  router.get('/:uid/status', authenticate(), validate(uidParamSchema, 'params'), (req, res) => {
    const { uid } = req.params;
    const online = presence ? presence.isOnline(uid) : false;
    res.json({
      ok: true,
      uid,
      online,
    });
  });

  return router;
}

module.exports = { createUsersRouter };
