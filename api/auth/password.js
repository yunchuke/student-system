const db = require('../../lib/db');
const { route, readBody, send, requireUser, HttpError } = require('../../lib/http');
const { hashPassword, verifyPassword } = require('../../lib/auth');

module.exports = route({
  async POST(req, res) {
    const user = requireUser(req);
    const body = await readBody(req);
    const oldPwd = String(body.old_password || body.oldPassword || '');
    const newPwd = String(body.new_password || body.newPassword || '');

    if (!oldPwd || !newPwd) throw new HttpError(400, '请填写原密码和新密码');
    if (newPwd.length < 6 || newPwd.length > 32) throw new HttpError(400, '新密码长度需为 6-32 位');
    if (newPwd === oldPwd) throw new HttpError(400, '新密码不能与原密码相同');

    if (user.role === 'admin') {
      const admin = await db.getAdminByUsername(user.username);
      if (!admin || !(await verifyPassword(oldPwd, admin.password_hash))) throw new HttpError(400, '原密码不正确');
      await db.updateAdminPassword(admin.id, await hashPassword(newPwd));
    } else {
      const student = await db.getStudentById(user.id);
      if (!student || !(await verifyPassword(oldPwd, student.password_hash))) throw new HttpError(400, '原密码不正确');
      await db.updateStudentPassword(student.id, await hashPassword(newPwd));
    }

    send(res, 200, { ok: true, message: '密码修改成功，请使用新密码登录' });
  }
});