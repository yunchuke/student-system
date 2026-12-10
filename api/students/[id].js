const db = require('../../lib/db');
const { route, readBody, send, requireUser, HttpError } = require('../../lib/http');
const { hashPassword } = require('../../lib/auth');
const { validateStudentInput } = require('../../lib/validate');

function resolveId(req) {
  const raw = (req.query && (req.query.id || req.query.studentId)) || null;
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(400, '学生 ID 不合法');
  return id;
}

module.exports = route({
  /* 查询单个学生：管理员可查任意，学生只能查自己 */
  async GET(req, res) {
    const user = requireUser(req);
    const id = resolveId(req);
    if (user.role === 'student' && user.id !== id) throw new HttpError(403, '只能查看本人信息');

    const student = await db.getStudentById(id);
    if (!student) throw new HttpError(404, '学生不存在或已被删除');
    const { password_hash, ...safe } = student;
    send(res, 200, { ok: true, student: safe });
  },

  /* 修改学生信息（管理员） */
  async PUT(req, res) {
    requireUser(req, ['admin']);
    const id = resolveId(req);
    const current = await db.getStudentById(id);
    if (!current) throw new HttpError(404, '学生不存在或已被删除');

    const body = await readBody(req);
    const data = validateStudentInput(body, { requirePassword: false });

    if (data.student_no !== current.student_no) {
      const dup = await db.getStudentByNo(data.student_no);
      if (dup) throw new HttpError(409, `学号 ${data.student_no} 已被占用`);
    }

    const payload = { ...data };
    if (body.reset_password) payload.password_hash = await hashPassword(String(body.reset_password));

    const updated = await db.updateStudent(id, payload);
    send(res, 200, { ok: true, message: '保存成功', student: updated });
  },

  /* 删除学生（管理员） */
  async DELETE(req, res) {
    requireUser(req, ['admin']);
    const id = resolveId(req);
    const ok = await db.deleteStudent(id);
    if (!ok) throw new HttpError(404, '学生不存在或已被删除');
    send(res, 200, { ok: true, message: '已删除该学生信息' });
  }
});