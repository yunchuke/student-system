const db = require('../../lib/db');
const { route, send } = require('../../lib/http');
const { currentUser } = require('../../lib/auth');

module.exports = route({
  async GET(req, res) {
    const user = currentUser(req);
    if (!user) return send(res, 200, { ok: true, user: null, mode: db.mode() });

    if (user.role === 'student') {
      const student = await db.getStudentById(user.id);
      if (!student) return send(res, 200, { ok: true, user: null, mode: db.mode() });
      const { password_hash, ...safe } = student;
      return send(res, 200, {
        ok: true,
        mode: db.mode(),
        user: { id: user.id, role: 'student', name: safe.name, username: safe.student_no },
        student: safe
      });
    }

    const admin = await db.getAdminById(user.id);
    if (!admin) return send(res, 200, { ok: true, user: null, mode: db.mode() });
    return send(res, 200, {
      ok: true,
      mode: db.mode(),
      user: { id: admin.id, role: 'admin', name: admin.name || '管理员', username: admin.username }
    });
  }
});