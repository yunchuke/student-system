const crypto = require('crypto');

/* ---------------- 会话密钥 ---------------- */
const SECRET =
  process.env.SESSION_SECRET ||
  crypto.createHash('sha256').update(process.env.DATABASE_URL || 'local-demo-secret').digest('hex');

const COOKIE_NAME = 'sms_token';
const MAX_AGE = 60 * 60 * 24 * 7; // 7 天

/* ---------------- 密码哈希 ---------------- */
// 优先使用 bcryptjs（与需求文档一致）；若未安装依赖则回退到 Node 内置 scrypt，两者都是加盐慢哈希
let bcrypt = null;
try {
  bcrypt = require('bcryptjs');
} catch (e) {
  bcrypt = null;
}

async function hashPassword(plain) {
  const pwd = String(plain || '');
  if (bcrypt) {
    return bcrypt.hash(pwd, 10);
  }
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(pwd, salt, 64).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

async function verifyPassword(plain, stored) {
  const pwd = String(plain || '');
  if (!stored) return false;
  if (stored.startsWith('$2')) {
    if (bcrypt) return bcrypt.compare(pwd, stored);
    return false;
  }
  if (stored.startsWith('scrypt$')) {
    const [, salt, hash] = stored.split('$');
    const calc = crypto.scryptSync(pwd, salt, 64).toString('hex');
    return crypto.timingSafeEqual(Buffer.from(calc, 'hex'), Buffer.from(hash, 'hex'));
  }
  return false;
}

/* ---------------- 无状态签名令牌 ---------------- */
function signToken(payload) {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SECRET).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function verifyToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [body, sig] = token.split('.');
  const expect = crypto.createHmac('sha256', SECRET).update(body).digest('base64url');
  const a = Buffer.from(sig || '');
  const b = Buffer.from(expect);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (payload.exp && Date.now() > payload.exp) return null;
    return payload;
  } catch (e) {
    return null;
  }
}

/* ---------------- Cookie ---------------- */
function parseCookies(req) {
  const raw = req.headers?.cookie || '';
  const out = {};
  raw.split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx > -1) out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
  });
  return out;
}

function setAuthCookie(res, payload) {
  const token = signToken({ ...payload, exp: Date.now() + MAX_AGE * 1000 });
  res.setHeader('Set-Cookie', `${COOKIE_NAME}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${MAX_AGE}`);
  return token;
}

function clearAuthCookie(res) {
  res.setHeader('Set-Cookie', `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`);
}

function currentUser(req) {
  const token = parseCookies(req)[COOKIE_NAME];
  return verifyToken(token);
}

module.exports = {
  hashPassword,
  verifyPassword,
  signToken,
  verifyToken,
  setAuthCookie,
  clearAuthCookie,
  currentUser,
  COOKIE_NAME
};