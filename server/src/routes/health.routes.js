const { Router } = require('express');
const { isFirebaseReady } = require('../config/firebase');

function createHealthRouter({ presence }) {
  const router = Router();

  router.get('/', (req, res) => {
    const stats = presence ? presence.getStats() : { onlineUsers: 0, activeSockets: 0 };

    res.json({
      ok: true,
      service: 'voxrelay-server',
      time: new Date().toISOString(),
      uptimeSeconds: Math.round(process.uptime()),
      firebaseConfigured: isFirebaseReady(),
      ...stats,
    });
  });

  return router;
}

module.exports = { createHealthRouter };
