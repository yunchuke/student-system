/* 统一数据访问层：配置了 DATABASE_URL 走 Neon(Postgres)，否则走本地演示存储 */
const demo = require('./store');

let sqlClient = null;
let loadError = null;

function useNeon() {
  return Boolean(process.env.DATABASE_URL);
}

function getSql() {
  if (!useNeon()) return null;
  if (sqlClient) return sqlClient;
  try {
    const { neon } = require('@neondatabase/serverless');
    sqlClient = neon(process.env.DATABASE_URL);
    return sqlClient;
  } catch (err) {
    loadError = err;
    throw new Error('缺少依赖 @neondatabase/serverless，请先执行 npm install');
  }
}

function assertSql() {
  const sql = getSql();
  if (!sql) throw new Error('未配置 DATABASE_URL');
  return sql;
}

const SELECT_FIELDS =
  'id, student_no, name, gender, age, class_name, major, phone, email, created_at, updated_at';

module.exports = {
  mode: () => (useNeon() ? 'neon' : 'demo'),

  async getAdminByUsername(username) {
    if (!useNeon()) return demo.getAdminByUsername(username);
    const sql = assertSql();
    const rows = await sql(
      'SELECT id, username, name, password_hash, created_at FROM admins WHERE username = $1 LIMIT 1',
      [String(username || '').trim()]
    );
    return rows[0] || null;
  },

  async getAdminById(id) {
    if (!useNeon()) return demo.getAdminById(id);
    const sql = assertSql();
    const rows = await sql('SELECT id, username, name FROM admins WHERE id = $1 LIMIT 1', [id]);
    return rows[0] || null;
  },

  async updateAdminPassword(id, hash) {
    if (!useNeon()) return demo.updateAdminPassword(id, hash);
    const sql = assertSql();
    await sql('UPDATE admins SET password_hash = $1 WHERE id = $2', [hash, id]);
    return true;
  },

  async listStudents({ q = '', gender = '', major = '', page = 1, pageSize = 8, sort = 'new' } = {}) {
    if (!useNeon()) return demo.listStudents({ q, gender, major, page, pageSize, sort });

    const sql = assertSql();
    const params = [];
    const where = [];
    const kw = String(q || '').trim();
    if (kw) {
      params.push(`%${kw}%`);
      const i = params.length;
      where.push(`(student_no ILIKE $${i} OR name ILIKE $${i} OR major ILIKE $${i} OR class_name ILIKE $${i})`);
    }
    if (gender) {
      params.push(gender);
      where.push(`gender = $${params.length}`);
    }
    if (major) {
      params.push(major);
      where.push(`major = $${params.length}`);
    }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

    const orderMap = {
      new: 'created_at DESC',
      no: 'student_no ASC',
      name: 'name ASC',
      age: 'age ASC'
    };
    const orderSql = orderMap[sort] || orderMap.new;

    const size = Math.max(1, Math.min(50, Number(pageSize) || 8));
    const current = Math.max(1, Number(page) || 1);
    const offset = (current - 1) * size;

    const totalRows = await sql(`SELECT COUNT(*)::int AS total FROM students ${whereSql}`, params);
    const listParams = params.concat([size, offset]);
    const rows = await sql(
      `SELECT ${SELECT_FIELDS} FROM students ${whereSql} ORDER BY ${orderSql} LIMIT $${listParams.length - 1} OFFSET $${listParams.length}`,
      listParams
    );

    return { rows, total: totalRows[0]?.total || 0, page: current, pageSize: size };
  },

  async getStudentById(id) {
    if (!useNeon()) return demo.getStudentById(id);
    const sql = assertSql();
    const rows = await sql(`SELECT ${SELECT_FIELDS}, password_hash FROM students WHERE id = $1 LIMIT 1`, [id]);
    return rows[0] || null;
  },

  async getStudentByNo(no) {
    if (!useNeon()) return demo.getStudentByNo(no);
    const sql = assertSql();
    const rows = await sql(`SELECT ${SELECT_FIELDS}, password_hash FROM students WHERE student_no = $1 LIMIT 1`, [
      String(no || '').trim()
    ]);
    return rows[0] || null;
  },

  async createStudent(data) {
    if (!useNeon()) return demo.createStudent(data);
    const sql = assertSql();
    const rows = await sql(
      `INSERT INTO students (student_no, name, gender, age, class_name, major, phone, email, password_hash)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING ${SELECT_FIELDS}`,
      [
        data.student_no,
        data.name,
        data.gender,
        data.age,
        data.class_name,
        data.major,
        data.phone || '',
        data.email || '',
        data.password_hash
      ]
    );
    return rows[0];
  },

  async updateStudent(id, data) {
    if (!useNeon()) return demo.updateStudent(id, data);
    const sql = assertSql();
    const fields = [
      'student_no',
      'name',
      'gender',
      'age',
      'class_name',
      'major',
      'phone',
      'email'
    ];
    const sets = [];
    const params = [];
    fields.forEach((f) => {
      params.push(data[f] ?? null);
      sets.push(`${f} = $${params.length}`);
    });
    if (data.password_hash) {
      params.push(data.password_hash);
      sets.push(`password_hash = $${params.length}`);
    }
    params.push(id);
    const rows = await sql(
      `UPDATE students SET ${sets.join(', ')}, updated_at = now() WHERE id = $${params.length} RETURNING ${SELECT_FIELDS}`,
      params
    );
    return rows[0] || null;
  },

  async deleteStudent(id) {
    if (!useNeon()) return demo.deleteStudent(id);
    const sql = assertSql();
    const rows = await sql('DELETE FROM students WHERE id = $1 RETURNING id', [id]);
    return rows.length > 0;
  },

  async updateStudentPassword(id, hash) {
    if (!useNeon()) return demo.updateStudentPassword(id, hash);
    const sql = assertSql();
    await sql('UPDATE students SET password_hash = $1, updated_at = now() WHERE id = $2', [hash, id]);
    return true;
  },

  async getStats() {
    if (!useNeon()) return demo.getStats();
    const sql = assertSql();
    const [agg, byMajor, recent, majorList] = await Promise.all([
      sql(`SELECT
          COUNT(*)::int AS total,
          COUNT(*) FILTER (WHERE gender = '男')::int AS male,
          COUNT(*) FILTER (WHERE gender = '女')::int AS female,
          COUNT(DISTINCT class_name)::int AS class_count,
          COUNT(DISTINCT major)::int AS major_count,
          COALESCE(ROUND(AVG(age)::numeric, 1), 0)::float AS avg_age
        FROM students`),
      sql(`SELECT major, COUNT(*)::int AS count FROM students WHERE major IS NOT NULL AND major <> ''
        GROUP BY major ORDER BY count DESC`),
      sql(`SELECT ${SELECT_FIELDS} FROM students ORDER BY created_at DESC LIMIT 5`),
      sql(`SELECT DISTINCT major FROM students WHERE major IS NOT NULL AND major <> '' ORDER BY major`)
    ]);
    const a = agg[0] || {};
    return {
      total: a.total || 0,
      male: a.male || 0,
      female: a.female || 0,
      classCount: a.class_count || 0,
      majorCount: a.major_count || 0,
      avgAge: a.avg_age || 0,
      byMajor,
      recent,
      majorList: majorList.map((r) => r.major)
    };
  }
};