const { route, send } = require('../../lib/http');
const { clearAuthCookie } = require('../../lib/auth');

module.exports = route({
  async POST(req, res) {
    clearAuthCookie(res);
    send(res, 200, { ok: true, message: '已退出登录' });
  }
});