-- 学生信息管理系统 · Neon (PostgreSQL) 初始化脚本
-- 在 Neon 控制台 -> SQL Editor 中整段执行，或运行 `npm run init-db`

CREATE TABLE IF NOT EXISTS admins (
  id            SERIAL PRIMARY KEY,
  username      VARCHAR(50)  UNIQUE NOT NULL,
  name          VARCHAR(50)  NOT NULL DEFAULT '系统管理员',
  password_hash TEXT         NOT NULL,
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS students (
  id            SERIAL PRIMARY KEY,
  student_no    VARCHAR(20)  UNIQUE NOT NULL,
  name          VARCHAR(50)  NOT NULL,
  gender        VARCHAR(4)   NOT NULL CHECK (gender IN ('男', '女')),
  age           INTEGER      CHECK (age BETWEEN 14 AND 60),
  class_name    VARCHAR(50)  NOT NULL,
  major         VARCHAR(50)  NOT NULL,
  phone         VARCHAR(20)  DEFAULT '',
  email         VARCHAR(100) DEFAULT '',
  password_hash TEXT         NOT NULL,
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_students_no    ON students (student_no);
CREATE INDEX IF NOT EXISTS idx_students_class ON students (class_name);
CREATE INDEX IF NOT EXISTS idx_students_major ON students (major);

-- 预置管理员：admin / admin（密码哈希由 scripts/init-db.js 用 bcrypt 生成后写入）
-- 若手工执行本脚本，可先执行下面的占位插入，再运行 `npm run init-db` 覆盖为正式哈希：
INSERT INTO admins (username, name, password_hash)
VALUES ('admin', '系统管理员', 'CHANGE_ME')
ON CONFLICT (username) DO NOTHING;

-- 演示学生数据（初始密码统一为 123456，由 init-db 脚本生成哈希后写入）
-- 为保证哈希正确，建议直接执行 `npm run init-db`，会自动完成建表 + 预置数据。