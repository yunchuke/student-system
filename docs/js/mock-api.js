/* 纯前端演示版：拦截所有 /api/* 请求，用 localStorage 模拟后端
   数据只存在当前浏览器里，刷新不丢，换设备不共享。 */
(function () {
  const KEY = 'sms_demo_v1';
  const DEFAULT_PWD = '123456';

  const SEED = [
    ['2024011501', '李姗珊', '女', 20, '网络工程2301', '网络工程', '13800001111', 'lishanshan@example.com'],
    ['2024011502', '王亦辰', '男', 21, '计算机2302', '计算机科学与技术', '13800001112', 'wangyichen@example.com'],
    ['2024011503', '陈思远', '男', 20, '软件工程2301', '软件工程', '13800001113', 'chensiyuan@example.com'],
    ['2024011504', '赵梦琪', '女', 19, '数据科学2301', '数据科学与大数据技术', '13800001114', 'zhaomengqi@example.com'],
    ['2024011505', '孙浩然', '男', 22, '网络工程2301', '网络工程', '13800001115', 'sunhaoran@example.com'],
    ['2024011506', '周晓琳', '女', 20, '计算机2301', '计算机科学与技术', '13800001116', 'zhouxiaolin@example.com'],
    ['2024011507', '吴俊杰', '男', 21, '人工智能2301', '人工智能', '13800001117', 'wujunjie@example.com'],
    ['2024011508', '郑雨桐', '女', 19, '软件工程2302', '软件工程', '13800001118', 'zhengyutong@example.com'],
    ['2024011509', '冯子豪', '男', 20, '数据科学2301', '数据科学与大数据技术', '13800001119', 'fengzihao@example.com'],
    ['2024011510', '许静怡', '女', 21, '人工智能2301', '人工智能', '13800001120', 'xujingyi@example.com']
  ];

  /* 简易摘要，避免明文直接落地（演示用，非生产级加密） */
  function digest(str) {
    let h1 = 0x811c9dc5;
    let h2 = 0x01000193;
    const s = 'sms$' + String(str);
    for (let i = 0; i < s.length; i += 1) {
      const c = s.charCodeAt(i);
      h1 = (h1 ^ c) * 16777619 >>> 0;
      h2 = (h2 + c * (i + 7)) >>> 0;
    }
    return h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0');
  }

  function seedData() {
    const now = Date.now();
    const data = {
      adminSeq: 2,
      studentSeq: SEED.length + 1,
      admins: [{ id: 1, username: 'admin', name: '系统管理员', pwd: digest('123456'), created_at: new Date(now).toISOString() }],
      students: [],
      session: null
    };
    SEED.forEach((row, i) => {
      const [no, name, gender, age, cls, major, phone, email] = row;
      const t = new Date(now - i * 86400000).toISOString();
      data.students.push({
        id: i + 1, student_no: no, name, gender, age,
        class_name: cls, major, phone, email,
        pwd: digest(DEFAULT_PWD), created_at: t, updated_at: t
      });
    });
    return data;
  }

  let db = null;
  function load() {
    if (db) return db;
    try {
      const raw = localStorage.getItem(KEY);
      db = raw ? JSON.parse(raw) : seedData();
    } catch (e) {
      db = seedData();
    }
    if (!db || !Array.isArray(db.students)) db = seedData();
    return db;
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { /* 忽略 */ }
  }
  function pub(s) {
    if (!s) return null;
    const c = JSON.parse(JSON.stringify(s));
    delete c.pwd;
    return c;
  }
  function me() {
    const d = load();
    return d.session || null;
  }

  function fail(status, message) {
    return { status, body: { ok: false, message } };
  }

  function validate(body, opts) {
    const b = body || {};
    const student_no = String(b.student_no || '').trim();
    if (!/^[0-9A-Za-z]{4,20}$/.test(student_no)) throw { status: 400, message: '学号需为 4-20 位数字或字母' };
    const name = String(b.name || '').trim();
    if (!name) throw { status: 400, message: '请填写姓名' };
    const gender = String(b.gender || '').trim();
    if (!['男', '女'].includes(gender)) throw { status: 400, message: '性别只能是男或女' };
    const age = Number(b.age);
    if (!Number.isInteger(age) || age < 10 || age > 80) throw { status: 400, message: '年龄需在 10-80 之间' };
    const class_name = String(b.class_name || '').trim();
    if (!class_name) throw { status: 400, message: '请填写班级' };
    const major = String(b.major || '').trim();
    if (!major) throw { status: 400, message: '请填写专业' };
    const phone = String(b.phone || '').trim();
    if (phone && !/^1[3-9]\d{9}$/.test(phone)) throw { status: 400, message: '手机号格式不正确' };
    const email = String(b.email || '').trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw { status: 400, message: '邮箱格式不正确' };
    return { student_no, name, gender, age, class_name, major, phone, email };
  }

  function listStudents(q) {
    const d = load();
    let rows = d.students.slice();
    const kw = String(q.get('q') || '').trim().toLowerCase();
    const gender = q.get('gender') || '';
    const major = q.get('major') || '';
    const sort = q.get('sort') || 'new';
    if (kw) rows = rows.filter((s) => [s.student_no, s.name, s.major, s.class_name].join(' ').toLowerCase().includes(kw));
    if (gender) rows = rows.filter((s) => s.gender === gender);
    if (major) rows = rows.filter((s) => s.major === major);

    if (sort === 'no') rows.sort((a, b) => a.student_no.localeCompare(b.student_no));
    else if (sort === 'name') rows.sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'));
    else if (sort === 'age') rows.sort((a, b) => a.age - b.age);
    else rows.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

    const total = rows.length;
    const size = Math.max(1, Math.min(50, Number(q.get('pageSize')) || 8));
    const page = Math.max(1, Number(q.get('page')) || 1);
    const start = (page - 1) * size;
    return { rows: rows.slice(start, start + size).map(pub), total, page, pageSize: size };
  }

  function stats() {
    const d = load();
    const rows = d.students;
    const total = rows.length;
    const male = rows.filter((s) => s.gender === '男').length;
    const female = rows.filter((s) => s.gender === '女').length;
    const classes = new Set(rows.map((s) => s.class_name).filter(Boolean));
    const majors = new Set(rows.map((s) => s.major).filter(Boolean));
    const avgAge = total ? rows.reduce((sum, s) => sum + (Number(s.age) || 0), 0) / total : 0;
    const map = {};
    rows.forEach((s) => { if (s.major) map[s.major] = (map[s.major] || 0) + 1; });
    const byMajor = Object.entries(map).map(([major, count]) => ({ major, count })).sort((a, b) => b.count - a.count);
    const recent = rows.slice().sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).slice(0, 5).map(pub);
    const majorList = Array.from(majors).sort((a, b) => a.localeCompare(b, 'zh-CN'));
    return {
      total, male, female,
      classCount: classes.size, majorCount: majors.size,
      avgAge: Math.round(avgAge * 10) / 10,
      byMajor, recent, majorList
    };
  }

  function handle(method, path, query, body) {
    const d = load();
    const user = me();

    /* ---------- 认证 ---------- */
    if (path === '/api/auth/login' && method === 'POST') {
      const role = String(body.role || 'admin');
      const username = String(body.username || '').trim();
      const password = String(body.password || '');
      if (!username || !password) return fail(400, '请输入用户名和密码');

      if (role === 'admin') {
        const a = d.admins.find((x) => x.username === username);
        if (!a || a.pwd !== digest(password)) return fail(401, '用户名或密码错误');
        d.session = { id: a.id, role: 'admin', name: a.name, username: a.username };
        save();
        return { status: 200, body: { ok: true, message: '登录成功', redirect: 'dashboard.html', user: d.session } };
      }
      const s = d.students.find((x) => x.student_no === username);
      if (!s || s.pwd !== digest(password)) return fail(401, '学号或密码错误');
      d.session = { id: s.id, role: 'student', name: s.name, username: s.student_no };
      save();
      return { status: 200, body: { ok: true, message: '登录成功', redirect: 'profile.html', user: d.session } };
    }

    if (path === '/api/auth/logout' && method === 'POST') {
      d.session = null;
      save();
      return { status: 200, body: { ok: true, message: '已退出登录', redirect: 'index.html' } };
    }

    if (path === '/api/auth/me' && method === 'GET') {
      if (!user) return fail(401, '未登录');
      return {
        status: 200,
        body: { ok: true, mode: 'local', user: { id: user.id, role: user.role, name: user.name, username: user.username } }
      };
    }

    if (path === '/api/auth/register' && method === 'POST') {
      let data;
      try { data = validate(body, {}); } catch (e) { return fail(e.status || 400, e.message); }
      const password = String(body.password || '');
      if (password.length < 6) return fail(400, '密码至少 6 位');
      if (d.students.some((x) => x.student_no === data.student_no)) return fail(409, `学号 ${data.student_no} 已被注册`);
      const now = new Date().toISOString();
      const row = { id: d.studentSeq++, ...data, pwd: digest(password), created_at: now, updated_at: now };
      d.students.push(row);
      d.session = { id: row.id, role: 'student', name: row.name, username: row.student_no };
      save();
      return { status: 201, body: { ok: true, message: '注册成功，已自动登录', redirect: 'profile.html', user: d.session } };
    }

    if (path === '/api/auth/password' && method === 'POST') {
      if (!user) return fail(401, '未登录');
      const oldPwd = String(body.old_password || '');
      const newPwd = String(body.new_password || '');
      if (newPwd.length < 6) return fail(400, '新密码至少 6 位');
      if (user.role === 'admin') {
        const a = d.admins.find((x) => x.id === user.id);
        if (!a || a.pwd !== digest(oldPwd)) return fail(400, '原密码不正确');
        a.pwd = digest(newPwd);
      } else {
        const s = d.students.find((x) => x.id === user.id);
        if (!s || s.pwd !== digest(oldPwd)) return fail(400, '原密码不正确');
        s.pwd = digest(newPwd);
      }
      save();
      return { status: 200, body: { ok: true, message: '密码修改成功，请重新登录', redirect: 'index.html' } };
    }

    if (!user) return fail(401, '未登录');

    /* ---------- 统计 ---------- */
    if (path === '/api/stats' && method === 'GET') {
      if (user.role !== 'admin') return fail(403, '没有权限');
      return { status: 200, body: { ok: true, ...stats() } };
    }

    /* ---------- 学生列表 / 新增 ---------- */
    if (path === '/api/students' && method === 'GET') {
      if (user.role !== 'admin') return fail(403, '没有权限');
      return { status: 200, body: { ok: true, ...listStudents(query) } };
    }

    if (path === '/api/students' && method === 'POST') {
      if (user.role !== 'admin') return fail(403, '没有权限');
      let data;
      try { data = validate(body, {}); } catch (e) { return fail(e.status || 400, e.message); }
      if (d.students.some((x) => x.student_no === data.student_no)) return fail(409, `学号 ${data.student_no} 已存在`);
      const plain = String(body.password || body.init_password || DEFAULT_PWD);
      if (plain.length < 6) return fail(400, '初始密码长度需至少 6 位');
      const now = new Date().toISOString();
      const row = { id: d.studentSeq++, ...data, pwd: digest(plain), created_at: now, updated_at: now };
      d.students.push(row);
      save();
      return { status: 201, body: { ok: true, message: `新增成功，初始密码：${plain}`, student: pub(row) } };
    }

    /* ---------- 单个学生 ---------- */
    const m = path.match(/^\/api\/students\/(\d+)$/);
    if (m) {
      const id = Number(m[1]);
      const s = d.students.find((x) => x.id === id);

      if (method === 'GET') {
        if (user.role === 'student' && user.id !== id) return fail(403, '只能查看本人信息');
        if (!s) return fail(404, '学生不存在或已被删除');
        return { status: 200, body: { ok: true, student: pub(s) } };
      }
      if (user.role !== 'admin') return fail(403, '没有权限');

      if (method === 'PUT') {
        if (!s) return fail(404, '学生不存在或已被删除');
        let data;
        try { data = validate(body, {}); } catch (e) { return fail(e.status || 400, e.message); }
        if (data.student_no !== s.student_no && d.students.some((x) => x.student_no === data.student_no)) {
          return fail(409, `学号 ${data.student_no} 已被占用`);
        }
        Object.assign(s, data, { updated_at: new Date().toISOString() });
        if (body.reset_password) {
          if (String(body.reset_password).length < 6) return fail(400, '重置密码至少 6 位');
          s.pwd = digest(String(body.reset_password));
        }
        save();
        return { status: 200, body: { ok: true, message: '保存成功', student: pub(s) } };
      }

      if (method === 'DELETE') {
        if (!s) return fail(404, '学生不存在或已被删除');
        d.students = d.students.filter((x) => x.id !== id);
        if (d.session && d.session.role === 'student' && d.session.id === id) d.session = null;
        save();
        return { status: 200, body: { ok: true, message: '已删除该学生信息' } };
      }
    }

    return fail(404, '接口不存在');
  }

  const nativeFetch = window.fetch.bind(window);
  window.fetch = function (input, init) {
    const url = typeof input === 'string' ? input : (input && input.url) || '';
    if (url.indexOf('/api/') === -1) return nativeFetch(input, init);

    const opts = init || {};
    const method = String(opts.method || 'GET').toUpperCase();
    let body = {};
    if (opts.body) {
      try { body = typeof opts.body === 'string' ? JSON.parse(opts.body) : opts.body; } catch (e) { body = {}; }
    }

    const abs = new URL(url, location.href);
    const path = abs.pathname.replace(/^.*?\/api\//, '/api/');
    let out;
    try {
      out = handle(method, path, abs.searchParams, body);
    } catch (e) {
      out = e && e.status ? fail(e.status, e.message) : fail(500, '演示数据异常');
    }

    return Promise.resolve(new Response(JSON.stringify(out.body), {
      status: out.status,
      headers: { 'Content-Type': 'application/json; charset=utf-8' }
    }));
  };

  /* 首次访问时把种子数据写进去 */
  load();
  save();
})();