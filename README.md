# 学生信息管理系统

一个可直接运行、也可一键部署到 Vercel 的学生档案管理 Web 应用，**纯 HTML / CSS / JavaScript**，数据库为 **Neon（PostgreSQL）**，后端仅使用 Vercel Serverless Functions，无独立服务器进程。

---

## 一、功能一览

| 角色 | 能力 |
| --- | --- |
| 管理员 | 账号密码登录；学生信息增 / 删 / 改 / 查；搜索与多条件筛选；数据概览统计；修改自身密码 |
| 学生 | 注册（自动登录）；学号 + 密码登录；仅查看本人信息；修改密码 |

- 密码使用 **bcrypt（bcryptjs）** 加盐哈希存储，数据库中不保存明文。
- 会话使用 HMAC-SHA256 签名的 HttpOnly Cookie，无状态校验，适配 Serverless。
- 管理员可查看全部学生，学生只能访问自己的档案（接口层 403 拦截，非仅前端隐藏）。
- 全站 UTF-8，中文输入、显示、检索、排序均正常。

## 二、7 个页面

| # | 页面 | 文件 | 说明 |
| --- | --- | --- | --- |
| 1 | 登录页 | `index.html` | 管理员 / 学生双身份切换登录 |
| 2 | 注册页 | `register.html` | 学生注册，学号唯一校验 |
| 3 | 数据概览 | `dashboard.html` | 统计卡片、专业分布条形图、最近录入、快捷入口 |
| 4 | 学生信息管理 | `students.html` | 列表、关键词搜索、性别 / 专业筛选、排序、分页、删除 |
| 5 | 新增 / 编辑 | `student-form.html` | 新增学生；`?id=` 进入编辑并可重置密码 |
| 6 | 学生详情 | `student-detail.html` | 完整档案展示、编辑与删除入口 |
| 7 | 个人信息 | `profile.html` | 学生查看本人档案；管理员查看账号信息；均支持改密码 |

外加 `404.html` 兜底页。

界面预览见 `screenshots/` 目录（登录、概览、列表、编辑、详情、学生端、移动端）。

## 三、目录结构

```
student-management/
├─ api/                    Vercel Serverless 接口
│  ├─ auth/                login / register / logout / me / password
│  ├─ students/            index.js（列表、新增）、[id].js（详情、修改、删除）
│  └─ stats.js             统计数据
├─ lib/
│  ├─ auth.js              密码哈希、令牌签发校验、Cookie
│  ├─ db.js                数据访问层（Neon / 本地演示双实现）
│  ├─ store.js             本地 JSON 演示存储
│  ├─ http.js              请求解析、统一错误处理、权限校验
│  └─ validate.js          字段校验
├─ *.html                 7 个页面 + 404（部署在站点根目录）
├─ css/  js/               样式与公共脚本
├─ db/schema.sql           建表 SQL
├─ scripts/init-db.js      一键初始化数据库并写入预置账号与演示数据
├─ server.js               本地开发服务器（无需 Vercel CLI）
├─ vercel.json             部署路由配置
└─ .env.example            环境变量模板
```

## 四、本地运行

```bash
cd D:\student-management
npm install
npm run dev
```

打开 http://localhost:3000

> 未配置 `DATABASE_URL` 时会自动进入**本地演示模式**：使用 `data/demo.json` 存储，首次运行自动生成 10 条演示学生数据，功能与线上完全一致（顶部会显示「演示数据」标识）。

预置账号：

| 身份 | 账号 | 密码 |
| --- | --- | --- |
| 管理员 | `admin` | `123456` |
| 学生（演示） | `2024011501` ~ `2024011510` | `123456` |

## 五、接入 Neon 数据库

1. Neon 控制台新建项目，复制 **Connection string**（形如 `postgresql://user:pass@ep-xxx.aws.neon.tech/neondb?sslmode=require`）。
2. 本地：把 `.env.example` 复制为 `.env.local`，填入 `DATABASE_URL`。
3. 初始化表结构与数据：

```bash
npm run init-db
```

脚本会自动建表、写入 `admin/123456` 管理员、写入 10 条演示学生（密码 `123456`），可重复执行（已存在则跳过）。

## 六、部署到 Vercel

```bash
npm i -g vercel
vercel login
vercel
```

1. 在 Vercel 项目 **Settings → Environment Variables** 添加 `DATABASE_URL`（以及可选 `SESSION_SECRET`），环境勾选 Production / Preview / Development。
2. **Settings → Deployment Protection** 设为 `None`，避免访问时被要求输入密码。
3. 重新部署 `vercel --prod`，访问根路径即为登录页。
4. 生产库初始化：把 `.env.local` 指向 Neon 生产连接串后执行 `npm run init-db`。

`vercel.json` 已配置重写规则：根路径 `/` → `index.html`，`/api/*` 交给 Serverless Functions。页面、样式、脚本都放在仓库根目录，Vercel 直接作为静态资源托管。

## 七、接口速查

| 方法 | 路径 | 权限 | 说明 |
| --- | --- | --- | --- |
| POST | `/api/auth/login` | 公开 | `{ role, username, password }` |
| POST | `/api/auth/register` | 公开 | 学生注册并自动登录 |
| GET | `/api/auth/me` | 登录 | 当前用户信息 |
| POST | `/api/auth/logout` | 登录 | 退出 |
| POST | `/api/auth/password` | 登录 | 修改自身密码 |
| GET | `/api/students` | 管理员 | `q / gender / major / page / pageSize / sort` |
| POST | `/api/students` | 管理员 | 新增学生（初始密码默认 `123456`） |
| GET | `/api/students/:id` | 管理员 / 本人 | 学生详情 |
| PUT | `/api/students/:id` | 管理员 | 修改学生，可传 `reset_password` |
| DELETE | `/api/students/:id` | 管理员 | 删除学生 |
| GET | `/api/stats` | 管理员 | 统计数据 |

## 八、界面说明

- 移动优先响应式：≤900px 侧边栏变为抽屉，≤640px 学生表格自动转为卡片列表。
- 统一设计语言：靛蓝渐变侧栏、圆角卡片、柔和阴影、骨架屏加载、Toast 提示、二次确认弹窗。
- 表单前后端双重校验，错误提示为中文口语化文案。

## 九、注意事项

- 首次部署后请立即修改默认管理员密码（账号设置页）。
- `SESSION_SECRET` 建议显式配置一长串随机字符；未配置时由 `DATABASE_URL` 派生，更换数据库会导致已登录会话失效。
- 学生注册接口对学号唯一性做了数据库层约束（`UNIQUE`），并发注册不会产生重复记录。
---

## 线上地址

https://project-8h4qj.vercel.app

已部署在 Vercel（项目 studenthtmlvercelplan，团队 lss060513-2954），数据库为 Neon Postgres，运行时 mode: neon。
推送到 GitHub yunchuke/student-system 的 main 分支即自动构建部署。

线上已验证：9 个页面 / 静态资源全部 200；/api/auth/login、/api/auth/me、/api/stats、/api/students 全通；错误密码返回 401，重复学号返回 409；/lib、/scripts、/db、/data、server.js 等源码路径已通过 ercel.json 的 redirects 统一拦到 404 页。
---

## 两个线上地址

| 版本 | 地址 | 说明 |
|---|---|---|
| Vercel 正式版 | https://project-8h4qj.vercel.app | 真实 Vercel Serverless + Neon Postgres，支持多用户共享数据 |
| GitHub Pages 演示版 | https://yunchuke.github.io/student-system/ | 纯前端，数据存在浏览器 localStorage，不需要数据库，国内网络一般可直接打开 |

演示版源码在 `docs/` 目录，由 `docs/js/mock-api.js` 拦截所有 `/api/*` 请求，用 localStorage 模拟后端，页面代码与正式版共用。修改个人设备的数据互不影响，清除浏览器数据即重置为初始 10 条演示学生。

两个地址使用同一套账号：管理员 `admin` / `123456`，学生 `2024011501` ~ `2024011510` / `123456`。