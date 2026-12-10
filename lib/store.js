const { hashPassword } = require('./auth');

/* 未配置 DATABASE_URL 时使用的本地演示存储（JSON 文件持久化），方便直接预览界面 */
const fs = require('fs');
const path = require('path');

const FILE = path.join(__dirname, '..', 'data', 'demo.json');

const SEED_STUDENTS = [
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

let cache = null;

async function load() {
  if (cache) return cache;
  if (fs.existsSync(FILE)) {
    try {
      cache = JSON.parse(fs.readFileSync(FILE, 'utf8'));
    } catch (e) {
      cache = null;
    }
  }
  if (!cache) {
    const now = new Date().toISOString();
    cache = {
      adminSeq: 2,
      studentSeq: SEED_STUDENTS.length + 1,
      admins: [
        {
          id: 1,
          username: 'admin',
          name: '系统管理员',
          password_hash: await hashPassword('123456'),
          created_at: now
        }
      ],
      students: []
    };
    for (let i = 0; i < SEED_STUDENTS.length; i += 1) {
      const [no, name, gender, age, cls, major, phone, email] = SEED_STUDENTS[i];
      cache.students.push({
        id: i + 1,
        student_no: no,
        name,
        gender,
        age,
        class_name: cls,
        major,
        phone,
        email,
        password_hash: await hashPassword('123456'),
        created_at: new Date(Date.now() - i * 86400000).toISOString(),
        updated_at: new Date(Date.now() - i * 86400000).toISOString()
      });
    }
    save();
  }
  return cache;
}

function save() {
  try {
    if (!fs.existsSync(path.dirname(FILE))) fs.mkdirSync(path.dirname(FILE), { recursive: true });
    fs.writeFileSync(FILE, JSON.stringify(cache, null, 2), 'utf8');
  } catch (e) {
    /* 只读环境下忽略持久化错误 */
  }
}

const clone = (o) => JSON.parse(JSON.stringify(o));
const publicStudent = (s) => {
  const { password_hash, ...rest } = s;
  return clone(rest);
};

module.exports = {
  async getAdminByUsername(username) {
    const db = await load();
    const admin = db.admins.find((a) => a.username === String(username || '').trim());
    return admin ? clone(admin) : null;
  },

  async getAdminById(id) {
    const db = await load();
    const admin = db.admins.find((a) => a.id === Number(id));
    return admin ? clone(admin) : null;
  },

  async updateAdminPassword(id, hash) {
    const db = await load();
    const admin = db.admins.find((a) => a.id === Number(id));
    if (!admin) return false;
    admin.password_hash = hash;
    save();
    return true;
  },

  async listStudents({ q = '', gender = '', major = '', page = 1, pageSize = 8, sort = 'new' }) {
    const db = await load();
    let rows = db.students.slice();
    const kw = String(q).trim().toLowerCase();
    if (kw) {
      rows = rows.filter((s) =>
        [s.student_no, s.name, s.major, s.class_name].join(' ').toLowerCase().includes(kw)
      );
    }
    if (gender) rows = rows.filter((s) => s.gender === gender);
    if (major) rows = rows.filter((s) => s.major === major);

    if (sort === 'no') rows.sort((a, b) => a.student_no.localeCompare(b.student_no));
    else if (sort === 'name') rows.sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'));
    else if (sort === 'age') rows.sort((a, b) => a.age - b.age);
    else rows.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

    const total = rows.length;
    const size = Math.max(1, Math.min(50, Number(pageSize) || 8));
    const current = Math.max(1, Number(page) || 1);
    const start = (current - 1) * size;
    return {
      rows: rows.slice(start, start + size).map(publicStudent),
      total,
      page: current,
      pageSize: size
    };
  },

  async getStudentById(id) {
    const db = await load();
    const s = db.students.find((x) => x.id === Number(id));
    return s ? clone(s) : null;
  },

  async getStudentByNo(no) {
    const db = await load();
    const s = db.students.find((x) => x.student_no === String(no || '').trim());
    return s ? clone(s) : null;
  },

  async createStudent(data) {
    const db = await load();
    const now = new Date().toISOString();
    const row = {
      id: db.studentSeq++,
      student_no: data.student_no,
      name: data.name,
      gender: data.gender,
      age: data.age,
      class_name: data.class_name,
      major: data.major,
      phone: data.phone || '',
      email: data.email || '',
      password_hash: data.password_hash,
      created_at: now,
      updated_at: now
    };
    db.students.push(row);
    save();
    return publicStudent(row);
  },

  async updateStudent(id, data) {
    const db = await load();
    const s = db.students.find((x) => x.id === Number(id));
    if (!s) return null;
    Object.assign(s, {
      student_no: data.student_no,
      name: data.name,
      gender: data.gender,
      age: data.age,
      class_name: data.class_name,
      major: data.major,
      phone: data.phone || '',
      email: data.email || '',
      updated_at: new Date().toISOString()
    });
    if (data.password_hash) s.password_hash = data.password_hash;
    save();
    return publicStudent(s);
  },

  async deleteStudent(id) {
    const db = await load();
    const idx = db.students.findIndex((x) => x.id === Number(id));
    if (idx === -1) return false;
    db.students.splice(idx, 1);
    save();
    return true;
  },

  async updateStudentPassword(id, hash) {
    const db = await load();
    const s = db.students.find((x) => x.id === Number(id));
    if (!s) return false;
    s.password_hash = hash;
    save();
    return true;
  },

  async getStats() {
    const db = await load();
    const rows = db.students;
    const total = rows.length;
    const male = rows.filter((s) => s.gender === '男').length;
    const female = rows.filter((s) => s.gender === '女').length;
    const classes = new Set(rows.map((s) => s.class_name).filter(Boolean));
    const majors = new Set(rows.map((s) => s.major).filter(Boolean));
    const avgAge = total ? rows.reduce((sum, s) => sum + (Number(s.age) || 0), 0) / total : 0;
    const majorMap = {};
    rows.forEach((s) => {
      if (s.major) majorMap[s.major] = (majorMap[s.major] || 0) + 1;
    });
    const byMajor = Object.entries(majorMap)
      .map(([major, count]) => ({ major, count }))
      .sort((a, b) => b.count - a.count);
    const recent = rows
      .slice()
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .slice(0, 5)
      .map(publicStudent);
    const majorList = Array.from(majors).sort((a, b) => a.localeCompare(b, 'zh-CN'));
    return {
      total,
      male,
      female,
      classCount: classes.size,
      majorCount: majors.size,
      avgAge: Math.round(avgAge * 10) / 10,
      byMajor,
      recent,
      majorList
    };
  }
};