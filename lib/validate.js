const { HttpError } = require('./http');

const trim = (v) => (v === undefined || v === null ? '' : String(v).trim());

function validateStudentInput(body, { requirePassword = false } = {}) {
  const data = {
    student_no: trim(body.student_no || body.studentNo),
    name: trim(body.name),
    gender: trim(body.gender),
    age: body.age === '' || body.age === undefined || body.age === null ? null : Number(body.age),
    class_name: trim(body.class_name || body.className),
    major: trim(body.major),
    phone: trim(body.phone),
    email: trim(body.email),
    password: trim(body.password)
  };

  if (!/^[0-9A-Za-z]{4,20}$/.test(data.student_no)) throw new HttpError(400, '学号需为 4-20 位数字或字母');
  if (data.name.length < 2 || data.name.length > 20) throw new HttpError(400, '姓名长度需在 2-20 个字符之间');
  if (!['男', '女'].includes(data.gender)) throw new HttpError(400, '请选择性别');
  if (!Number.isInteger(data.age) || data.age < 14 || data.age > 60) throw new HttpError(400, '年龄需为 14-60 之间的整数');
  if (!data.class_name || data.class_name.length > 50) throw new HttpError(400, '请填写班级（50 字以内）');
  if (!data.major || data.major.length > 50) throw new HttpError(400, '请填写专业（50 字以内）');
  if (data.phone && !/^1[3-9]\d{9}$/.test(data.phone)) throw new HttpError(400, '手机号格式不正确');
  if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) throw new HttpError(400, '邮箱格式不正确');
  if (requirePassword) {
    if (data.password.length < 6 || data.password.length > 32) throw new HttpError(400, '密码长度需为 6-32 位');
  }
  return data;
}

module.exports = { validateStudentInput, trim };