const { Router } = require('express');
const { createHealthRouter } = require('./health.routes');
const { createUsersRouter } = require('./users.routes');

function createApiRouter({ presence }) {
  const router = Router();

  router.use('/health', createHealthRouter({ presence }));
  router.use('/users', createUsersRouter({ presence }));

  return router;
}

module.exports = { createApiRouter };
