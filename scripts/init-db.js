/* 数据库初始化：建表 + 预置管理员 admin/123456 + 演示学生数据
   用法：在项目根目录执行  npm run init-db
   需要先配置 .env.local 中的 DATABASE_URL（或已设置同名环境变量） */
const fs = require('fs');
const path = require('path');
const { hashPassword } = require('../lib/auth');

/* 读取 .env.local */
(function loadEnv() {
  const file = path.join(__dirname, '..', '.env.local');
  if (!fs.existsSync(file)) return;
  fs.readFileSync(file, 'utf8')
    .split(/\r?\n/)
    .forEach((line) => {
      const t = line.trim();
      if (!t || t.startsWith('#')) return;
      const i = t.indexOf('=');
      if (i === -1) return;
      const key = t.slice(0, i).trim();
      let val = t.slice(i + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) val = val.slice(1, -1);
      if (!process.env[key]) process.env[key] = val;
    });
})();

const DEMO_STUDENTS = [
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

async function main() {
  if (!process.env.DATABASE_URL) {
    console.error('\n[×] 未找到 DATABASE_URL。\n    请把 .env.example 复制为 .env.local 并填入 Neon 连接串，或先设置环境变量。\n');
    process.exit(1);
  }

  let neon;
  try {
    ({ neon } = require('@neondatabase/serverless'));
  } catch (e) {
    console.error('\n[×] 缺少依赖，请先执行：npm install\n');
    process.exit(1);
  }

  const sql = neon(process.env.DATABASE_URL);

  console.log('→ 创建表结构…');
  await sql(`
    CREATE TABLE IF NOT EXISTS admins (
      id SERIAL PRIMARY KEY,
      username VARCHAR(50) UNIQUE NOT NULL,
      name VARCHAR(50) NOT NULL DEFAULT '系统管理员',
      password_hash TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )`);
  await sql(`
    CREATE TABLE IF NOT EXISTS students (
      id SERIAL PRIMARY KEY,
      student_no VARCHAR(20) UNIQUE NOT NULL,
      name VARCHAR(50) NOT NULL,
      gender VARCHAR(4) NOT NULL CHECK (gender IN ('男','女')),
      age INTEGER CHECK (age BETWEEN 14 AND 60),
      class_name VARCHAR(50) NOT NULL,
      major VARCHAR(50) NOT NULL,
      phone VARCHAR(20) DEFAULT '',
      email VARCHAR(100) DEFAULT '',
      password_hash TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )`);
  await sql('CREATE INDEX IF NOT EXISTS idx_students_no ON students (student_no)');
  await sql('CREATE INDEX IF NOT EXISTS idx_students_class ON students (class_name)');
  await sql('CREATE INDEX IF NOT EXISTS idx_students_major ON students (major)');

  console.log('→ 预置管理员 admin / 123456');
  const adminHash = await hashPassword('123456');
  await sql(
    `INSERT INTO admins (username, name, password_hash) VALUES ('admin', '系统管理员', $1)
     ON CONFLICT (username) DO UPDATE SET password_hash = EXCLUDED.password_hash, name = EXCLUDED.name`,
    [adminHash]
  );

  console.log('→ 写入演示学生数据（初始密码 123456）');
  const stuHash = await hashPassword('123456');
  for (const s of DEMO_STUDENTS) {
    await sql(
      `INSERT INTO students (student_no, name, gender, age, class_name, major, phone, email, password_hash)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       ON CONFLICT (student_no) DO NOTHING`,
      [...s, stuHash]
    );
  }

  const total = await sql('SELECT COUNT(*)::int AS c FROM students');
  console.log(`\n[✓] 初始化完成，当前学生记录：${total[0].c} 条`);
  console.log('    管理员登录：admin / 123456');
  console.log('    学生登录示例：2024011501 / 123456\n');
}

main().catch((err) => {
  console.error('\n[×] 初始化失败：', err.message, '\n');
  process.exit(1);
});