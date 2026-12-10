const { currentUser } = require('./auth');

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

async function readBody(req) {
  if (req.body !== undefined && req.body !== null && typeof req.body === 'object') return req.body;
  if (!req.body) return {};
  const raw = typeof req.body === 'string' ? req.body : String(req.body);
  if (!raw.trim()) return {};
  try {
    return JSON.parse(raw);
  } catch (e) {
    throw new HttpError(400, '请求内容不是合法的 JSON');
  }
}

function send(res, status, data) {
  const body = JSON.stringify(data);
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(body);
}

function requireUser(req, roles) {
  const user = currentUser(req);
  if (!user) throw new HttpError(401, '登录状态已失效，请重新登录');
  if (roles && roles.length && !roles.includes(user.role)) {
    throw new HttpError(403, '没有权限执行该操作');
  }
  return user;
}

/* 包装 handler，统一异常与 405 处理 */
function route(handlers) {
  const map = typeof handlers === 'function' ? { ALL: handlers } : handlers;
  return async function handler(req, res) {
    try {
      const method = (req.method || 'GET').toUpperCase();
      const fn = map[method] || map.ALL;
      if (!fn) throw new HttpError(405, `不支持的请求方法：${method}`);
      await fn(req, res);
    } catch (err) {
      const status = err.status || 500;
      if (status >= 500) console.error('[api error]', err);
      send(res, status, { ok: false, message: err.message || '服务器内部错误' });
    }
  };
}

module.exports = { HttpError, readBody, send, requireUser, route };