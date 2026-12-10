/* 本地开发服务器：无需安装 Vercel CLI，直接 node server.js 即可预览完整功能 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');

/* 读取 .env.local */
(function loadEnv() {
  const file = path.join(__dirname, '.env.local');
  if (!fs.existsSync(file)) return;
  fs.readFileSync(file, 'utf8')
    .split(/\r?\n/)
    .forEach((line) => {
      const t = line.trim();
      if (!t || t.startsWith('#')) return;
      const i = t.indexOf('=');
      if (i === -1) return;
      const key = t.slice(0, i).trim();
      let val = t.slice(i + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (!process.env[key]) process.env[key] = val;
    });
})();

const PORT = Number(process.env.PORT || 3000);
const WEB_ROOT = __dirname;
const API_DIR = path.join(__dirname, 'api');

/* 本地开发时禁止直接暴露的路径 */
const BLOCKED_PREFIX = ['/api/', '/lib/', '/db/', '/scripts/', '/data/', '/node_modules/', '/.git/', '/.vercel/'];
const BLOCKED_FILES = [
  '/server.js',
  '/package.json',
  '/package-lock.json',
  '/vercel.json',
  '/.env',
  '/.env.local',
  '/.env.example',
  '/.gitignore',
  '/.vercelignore'
];

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2'
};

function parseQuery(searchParams) {
  const q = {};
  for (const [k, v] of searchParams.entries()) q[k] = v;
  return q;
}

async function readRawBody(req) {
  return new Promise((resolve) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
  });
}

function resolveApiFile(pathname) {
  const segments = pathname.replace(/^\/api\/?/, '').split('/').filter(Boolean);
  if (!segments.length) return null;
  const file = path.join(API_DIR, ...segments) + '.js';
  if (fs.existsSync(file)) return { file, params: {} };

  const indexPath = path.join(API_DIR, ...segments, 'index.js');
  if (fs.existsSync(indexPath)) return { file: indexPath, params: {} };

  /* 动态路由：/api/students/12 -> api/students/[id].js */
  if (segments.length >= 2) {
    const dir = path.join(API_DIR, ...segments.slice(0, -1));
    const value = segments[segments.length - 1];
    if (fs.existsSync(dir)) {
      const candidates = fs.readdirSync(dir).filter((f) => /^\[.+\]\.js$/.test(f));
      if (candidates.length) {
        const match = candidates[0].match(/^\[(.+)\]\.js$/);
        return { file: path.join(dir, candidates[0]), params: { [match[1]]: value } };
      }
    }
  }
  return null;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = decodeURIComponent(url.pathname);

  if (pathname === '/favicon.ico') {
    res.statusCode = 204;
    return res.end();
  }

  if (pathname.startsWith('/api/')) {
    const target = resolveApiFile(pathname);
    if (!target) {
      res.statusCode = 404;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      return res.end(JSON.stringify({ ok: false, message: '接口不存在' }));
    }

    const raw = await readRawBody(req);
    if (raw) {
      req.body = raw;
      try {
        req.body = JSON.parse(raw);
      } catch (e) {
        /* 保留原始字符串 */
      }
    }
    req.query = { ...parseQuery(url.searchParams), ...target.params };

    try {
      delete require.cache[require.resolve(target.file)];
      const handler = require(target.file);
      return await handler(req, res);
    } catch (err) {
      console.error(err);
      if (!res.headersSent) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
      }
      return res.end(JSON.stringify({ ok: false, message: err.message || '服务器内部错误' }));
    }
  }

  /* 静态资源 */
  const blocked =
    BLOCKED_FILES.includes(pathname) ||
    BLOCKED_PREFIX.some((prefix) => pathname.startsWith(prefix)) ||
    pathname === '/api';
  if (blocked) {
    res.statusCode = 404;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    return res.end('Not Found');
  }

  let rel = pathname === '/' ? '/index.html' : pathname;
  let file = path.join(WEB_ROOT, rel);
  if (!file.startsWith(WEB_ROOT)) {
    res.statusCode = 403;
    return res.end('Forbidden');
  }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
  if (!fs.existsSync(file)) {
    const notFound = path.join(WEB_ROOT, '404.html');
    res.statusCode = 404;
    if (fs.existsSync(notFound)) {
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      return res.end(fs.readFileSync(notFound));
    }
    return res.end('Not Found');
  }

  res.setHeader('Content-Type', MIME[path.extname(file).toLowerCase()] || 'application/octet-stream');
  res.setHeader('Cache-Control', 'no-cache');
  fs.createReadStream(file).pipe(res);
});

server.listen(PORT, () => {
  const mode = process.env.DATABASE_URL ? 'Neon 数据库' : '本地演示数据（data/demo.json）';
  console.log(`\n  学生信息管理系统 已启动`);
  console.log(`  地址：http://localhost:${PORT}`);
  console.log(`  数据源：${mode}`);
  console.log(`  管理员：admin / admin    学生示例：2024011501 / 123456\n`);
});