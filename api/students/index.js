const db = require('../../lib/db');
const { route, readBody, send, requireUser, HttpError } = require('../../lib/http');
const { hashPassword } = require('../../lib/auth');
const { validateStudentInput } = require('../../lib/validate');

const DEFAULT_PWD = '123456';

module.exports = route({
  /* 查询学生列表（管理员） */
  async GET(req, res) {
    requireUser(req, ['admin']);
    const q = req.query || {};
    const result = await db.listStudents({
      q: q.q || '',
      gender: q.gender || '',
      major: q.major || '',
      page: q.page || 1,
      pageSize: q.pageSize || 8,
      sort: q.sort || 'new'
    });
    send(res, 200, { ok: true, ...result });
  },

  /* 新增学生（管理员） */
  async POST(req, res) {
    requireUser(req, ['admin']);
    const body = await readBody(req);
    const data = validateStudentInput(body, { requirePassword: false });

    const exists = await db.getStudentByNo(data.student_no);
    if (exists) throw new HttpError(409, `学号 ${data.student_no} 已存在`);

    const plain = data.password || body.init_password || DEFAULT_PWD;
    if (String(plain).length < 6) throw new HttpError(400, '初始密码长度需至少 6 位');

    const student = await db.createStudent({ ...data, password_hash: await hashPassword(plain) });
    send(res, 201, {
      ok: true,
      message: `新增成功，初始密码：${plain}`,
      student
    });
  }
});