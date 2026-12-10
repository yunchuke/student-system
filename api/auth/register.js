const db = require('../../lib/db');
const { route, readBody, send, HttpError } = require('../../lib/http');
const { hashPassword, setAuthCookie } = require('../../lib/auth');
const { validateStudentInput } = require('../../lib/validate');

module.exports = route({
  async POST(req, res) {
    const body = await readBody(req);
    const data = validateStudentInput(body, { requirePassword: true });

    const exists = await db.getStudentByNo(data.student_no);
    if (exists) throw new HttpError(409, '该学号已注册，请直接登录');

    const password_hash = await hashPassword(data.password);
    const student = await db.createStudent({ ...data, password_hash });

    setAuthCookie(res, {
      id: student.id,
      role: 'student',
      name: student.name,
      username: student.student_no
    });

    send(res, 201, {
      ok: true,
      message: '注册成功，已自动登录',
      redirect: '/profile.html',
      student
    });
  }
});