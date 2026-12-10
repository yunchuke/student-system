const db = require('../../lib/db');
const { route, readBody, send, HttpError } = require('../../lib/http');
const { verifyPassword, setAuthCookie } = require('../../lib/auth');

module.exports = route({
  async POST(req, res) {
    const body = await readBody(req);
    const role = String(body.role || 'admin').trim();
    const username = String(body.username || '').trim();
    const password = String(body.password || '');

    if (!username || !password) throw new HttpError(400, '请填写账号和密码');

    if (role === 'admin') {
      const admin = await db.getAdminByUsername(username);
      if (!admin || !(await verifyPassword(password, admin.password_hash))) {
        throw new HttpError(401, '管理员账号或密码错误');
      }
      setAuthCookie(res, { id: admin.id, role: 'admin', name: admin.name || '管理员', username: admin.username });
      return send(res, 200, {
        ok: true,
        message: '登录成功',
        redirect: '/dashboard.html',
        user: { id: admin.id, role: 'admin', name: admin.name || '管理员', username: admin.username }
      });
    }

    if (role === 'student') {
      const student = await db.getStudentByNo(username);
      if (!student || !(await verifyPassword(password, student.password_hash))) {
        throw new HttpError(401, '学号或密码错误');
      }
      setAuthCookie(res, { id: student.id, role: 'student', name: student.name, username: student.student_no });
      return send(res, 200, {
        ok: true,
        message: '登录成功',
        redirect: '/profile.html',
        user: { id: student.id, role: 'student', name: student.name, username: student.student_no }
      });
    }

    throw new HttpError(400, '未知的登录类型');
  }
});