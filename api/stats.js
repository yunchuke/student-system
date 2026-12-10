const db = require('../lib/db');
const { route, send, requireUser } = require('../lib/http');

module.exports = route({
  async GET(req, res) {
    requireUser(req, ['admin']);
    const stats = await db.getStats();
    send(res, 200, { ok: true, ...stats });
  }
});