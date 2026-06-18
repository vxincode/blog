# 开发文档 (Development Guide)

> 个人博客全栈应用 · 开发者指南 v3
> 技术栈：Next.js 16 · React 19 · Drizzle ORM · PostgreSQL · Tailwind CSS v4 · Bun

---

## 目录

1. [技术栈总览](#1-技术栈总览)
2. [环境要求](#2-环境要求)
3. [项目初始化](#3-项目初始化)
4. [目录结构规范](#4-目录结构规范)
5. [开发工作流](#5-开发工作流)
6. [代码规范](#6-代码规范)
7. [Git 工作流](#7-git-工作流)
8. [环境变量](#8-环境变量)
9. [数据库开发流程](#9-数据库开发流程)
10. [调试](#10-调试)
11. [常见问题](#11-常见问题)

---

## 1. 技术栈总览

| 层级 | 技术 | 版本 | 用途 |
|------|------|------|------|
| 运行时 / 包管理 | **Bun** | ≥ 1（Dockerfile 用 `oven/bun:1`，含 `bun.lock`） | JS 运行时 + 包管理 + 打包 |
| 框架 | Next.js | **16.2.9** | 全栈框架（App Router + Turbopack） |
| UI 库 | React / react-dom | **19.2.4** | Server Components + Actions |
| 语言 | TypeScript | 5.x | 类型安全 |
| ORM | drizzle-orm / drizzle-kit | ^0.45.2 / ^0.31.10 | 类型安全数据库访问 |
| 数据库 | PostgreSQL | 16 | 关系型（Docker 容器） |
| 缓存 | ioredis | ^5.8 | 可选；未配置 `REDIS_URL` 时降级直连 DB |
| 样式 | Tailwind CSS | v4（`@tailwindcss/postcss` ^4） | CSS-first 配置 |
| 组件库 | shadcn/ui | ^4.11.0 | 可复制组件（基于 @base-ui/react） |
| 认证 | **自实现**（用户名/密码） | - | session cookie（非 Auth.js） |
| 密码哈希 | **bcryptjs** | ^3.0.3 | `bcrypt.hash` / `bcrypt.compare`，跨运行时兼容 |
| 内容编辑 | @wangeditor-next/editor | ^5.7.11 | 富文本编辑器（输出 HTML） |
| 内容渲染 | marked + shiki + sanitize-html | ^18 / ^4 / ^2.17.5 | Markdown 解析 + 语法高亮 + HTML 消毒 |
| 表单 | react-hook-form + zod | ^7.79 / ^4.4.3 | 运行时校验（含 `@hookform/resolvers` ^5.4） |
| 邮件 | nodemailer | ^9 | 评论 / 留言 / 友邻通知 |
| 图片处理 | sharp | ^0.35.1 | 上传缩略图生成 |
| 图标 | lucide-react | ^1.18 | SVG 图标 |
| 部署 | **Docker Compose** | - | app + postgres + redis + nginx + certbot |

> 说明：本站**不使用 MDX**，也**不使用 `Bun.password`**。正文由 wangEditor 富文本编辑器产出 HTML（兼容历史 Markdown），经 sanitize-html 消毒后用 Shiki 做代码高亮（见 `src/lib/render.ts`）。

### 为什么用 Bun

- **快**：`bun install` 与启动都显著快于 Node + npm。
- **一体化**：运行时 + 包管理 + 打包，工具链精简。
- **兼容**：Node API 兼容性已较高，Next.js / Drizzle / sharp 均可运行。
- 注：密码哈希刻意选用 **bcryptjs** 而非 `Bun.password`，以保证在 Node / Bun 等任意运行时下结果一致。

---

## 2. 环境要求

### 必需

```bash
bun --version    # 应 ≥ 1
git --version
docker --version          # 部署用，开发可选
docker compose version
```

### 安装 Bun

```bash
# Windows (PowerShell)
powershell -c "irm bun.sh/install.ps1 | iex"

# macOS / Linux
curl -fsSL https://bun.sh/install | bash
```

### 本地 PostgreSQL

**方式 A：Docker（推荐）** —— 用项目根目录的 `docker-compose.yml`：
```bash
docker compose up -d postgres
```

**方式 B：本地安装** PostgreSQL 16。

### 编辑器

VS Code + 扩展：ESLint、Tailwind CSS IntelliSense、PostCSS syntax。

---

## 3. 项目初始化

### 3.1 安装依赖

```bash
cd blog
bun install        # 依据 bun.lock 安装
```

### 3.2 核心依赖清单（已锁定版本，来自 package.json）

```bash
# 数据库
bun add drizzle-orm postgres
bun add -D drizzle-kit

# 认证（bcryptjs，不是 Bun.password）
bun add bcryptjs
bun add -D @types/bcryptjs

# UI 组件库（shadcn/ui 复制式，按需 add）
bunx shadcn@latest init
bunx shadcn@latest add button card input label textarea badge dialog dropdown-menu table tabs avatar separator select tooltip sonner

# 校验与表单
bun add zod react-hook-form @hookform/resolvers

# 内容：富文本编辑器 + 渲染（不是 MDX）
bun add @wangeditor-next/editor @wangeditor-next/editor-for-react
bun add marked shiki @shikijs/rehype unified rehype-parse rehype-stringify
bun add sanitize-html
bun add -D @types/sanitize-html

# 缓存 / 邮件 / 图片 / 主题 / 提示
bun add ioredis nodemailer sharp next-themes sonner

# 工具库
bun add date-fns lucide-react slugify clsx tailwind-merge class-variance-authority
```

> 项目**不安装** `@next/mdx` / `@mdx-js/*`，也**不使用** `bcrypt`（C++ 原生包）或 `Bun.password`——密码哈希统一走 `bcryptjs`。

### 3.3 package.json scripts（实际值）

```jsonc
{
  "scripts": {
    "dev": "next dev --turbopack",
    "dev:bun": "bun --bun run dev",     // 用 Bun 原生跑（更快）
    "build": "next build",
    "start": "next start",
    "lint": "eslint",                   // Next 16 + flat config，直接调 eslint（非 next lint）
    "typecheck": "tsc --noEmit",
    "db:generate": "drizzle-kit generate",
    "db:migrate": "drizzle-kit migrate",
    "db:push": "drizzle-kit push",
    "db:studio": "drizzle-kit studio"
  }
}
```

---

## 4. 目录结构规范

```
blog/
├── src/
│   ├── proxy.ts                    # Next.js 16 中间件（替代 middleware.ts）：保护 /admin、/api/admin
│   ├── app/
│   │   ├── layout.tsx              # 根布局
│   │   ├── globals.css             # 全局样式（Tailwind v4 + 主题变量）
│   │   ├── error.tsx
│   │   ├── global-error.tsx
│   │   ├── loading.tsx
│   │   ├── not-found.tsx
│   │   ├── sitemap.ts              # 动态 sitemap
│   │   ├── robots.ts               # robots.txt
│   │   ├── login/                  # 登录页（直接位于 app 下，非路由组）
│   │   ├── setup/                  # 引导初始化页（首次设置管理员）
│   │   ├── (public)/               # 公开访客路由组
│   │   │   ├── layout.tsx
│   │   │   ├── page.tsx            # 首页
│   │   │   ├── [slug]/             # 自定义页面（按 slug）
│   │   │   ├── about/              # 关于
│   │   │   ├── archive/            # 归档
│   │   │   ├── articles/           # 文章列表
│   │   │   │   └── [slug]/         # 文章详情（含评论、浏览统计）
│   │   │   ├── friends/            # 友邻
│   │   │   ├── gallery/            # 相册
│   │   │   │   └── [id]/           # 相册详情
│   │   │   ├── guestbook/          # 留言本
│   │   │   └── moments/            # 动态
│   │   ├── admin/                  # 后台（需登录 + admin 角色）
│   │   │   ├── layout.tsx
│   │   │   ├── page.tsx
│   │   │   ├── posts/ (+[id], +new)
│   │   │   ├── pages/  (+[id], +new)
│   │   │   ├── categories/
│   │   │   ├── moments/
│   │   │   ├── gallery/ (+[id], new)
│   │   │   ├── guestbook/
│   │   │   ├── comments/
│   │   │   ├── friends/
│   │   │   ├── navigation/ (+[id], +new)
│   │   │   └── settings/
│   │   └── api/                    # Route Handlers
│   │       ├── auth/{login,logout}/
│   │       ├── setup/
│   │       ├── upload/
│   │       ├── view/               # 文章浏览量统计
│   │       └── admin/              # 目录存在，目前为空
│   ├── components/
│   │   ├── ui/                     # shadcn 组件（15 个：avatar, badge, button, card,
│   │   │                           #   dialog, dropdown-menu, input, label, select,
│   │   │                           #   separator, sonner, table, tabs, textarea, tooltip）
│   │   ├── layout/                 # header, footer, admin-sidebar
│   │   ├── admin/                  # image-upload, review-buttons
│   │   ├── editor/                 # RichTextEditor, RichTextEditorLazy（wangEditor）
│   │   ├── article-lightbox.tsx
│   │   ├── flash-toast.tsx
│   │   ├── theme-provider.tsx
│   │   └── theme-toggle.tsx
│   └── lib/
│       ├── auth.ts                 # 用户名/密码认证（bcryptjs + DB session）
│       ├── cache.ts                # 缓存封装（Redis 不可用时降级直连 DB）
│       ├── redis.ts                # ioredis 单例（REDIS_URL 未配置返回 null）
│       ├── render.ts               # 正文渲染（marked/shiki/sanitize-html）
│       ├── upload.ts               # 图片上传与缩略图（sharp）
│       ├── notifications.ts        # 邮件通知（nodemailer）
│       ├── navigation.ts           # 导航拼装
│       ├── slug.ts                 # slug 生成
│       ├── flash.ts / flash-shared.ts  # 一次性提示消息
│       ├── redirect-guard.ts       # redirect 错误识别（供客户端包裹 Server Action）
│       ├── setup.ts                # 引导初始化判断
│       ├── utils.ts
│       ├── validators/auth.ts
│       ├── actions/                # Server Actions（按资源分文件：posts, pages,
│       │                           #   gallery, moments, navItems, settings, taxonomy,
│       │                           #   interactions, moderation 等）
│       └── db/
│           ├── index.ts            # postgres.js 客户端 + drizzle 实例
│           ├── schema.ts           # 表结构定义
│           ├── queries/            # 分模块查询（posts, pages, albums, comments,
│           │                       #   guestbook, moments, friends, navItems, settings, tags, categories 等）
│           └── migrations/         # drizzle-kit 生成的迁移 SQL
├── public/
├── docker-compose.yml              # 部署编排（app + postgres + redis + nginx + certbot）
├── Dockerfile                      # oven/bun:1 多阶段构建
├── nginx.conf                      # 反代 + 静态资源 + TLS
├── drizzle.config.ts
├── next.config.ts                  # output: 'standalone'
├── eslint.config.mjs               # ESLint flat config（非 .eslintrc.json）
├── postcss.config.mjs
├── components.json                 # shadcn 配置
├── tsconfig.json
├── .env.example
├── bun.lock
└── package.json
```

> **不存在的目录/文件**（原历史文档曾提及，现予以澄清）：无 `middleware.ts`（已由 `proxy.ts` 取代）、无 `lib/plugins/`、`lib/theme/`、`lib/seo.ts`、`plugins/`、`themes/`、`hooks/`、`plugins.config.ts`、`themes.config.ts`，也无 `(auth)` / `(admin)` 路由组（登录/初始化页直接位于 `app/` 下，后台为单层 `admin/`）。

### 命名规范

| 类型 | 规范 | 示例 |
|------|------|------|
| 组件文件 | PascalCase | `PostCard.tsx` |
| 工具/配置 | kebab/camelCase | `redirect-guard.ts` |
| 路由文件 | Next 约定 | `page.tsx`, `layout.tsx`, `route.ts` |
| 目录 | kebab-case | `guestbook/` |
| 组件/类型 | PascalCase | `PostCard`, `Post` |
| 函数/变量 | camelCase | `getPostById` |
| 常量 | UPPER_SNAKE | `BCRYPT_ROUNDS` |
| DB 表 | snake_case 复数 | `posts`, `guestbook_messages` |
| DB 列 | snake_case | `created_at` |

---

## 5. 开发工作流

### 日常开发

```bash
bun dev              # 等价 next dev --turbopack
# 或 bun run dev:bun（Bun 原生运行，更快）

docker compose up -d postgres   # 启动本地数据库（方式 A）

bun db:studio                   # 图形化查看数据
```

### 首次启动注意

数据库迁移后 `users` 表为空，应用进入**引导初始化模式**：访问受保护页面会被重定向到 `/setup` 设置管理员账号。完成初始化后可将 `SETUP_COMPLETED=true` 作为双保险（详见 `src/lib/setup.ts`、`src/lib/redirect-guard.ts`）。

### Schema 变更

```bash
# 1. 修改 src/lib/db/schema.ts
bun db:generate      # 生成迁移 SQL 到 src/lib/db/migrations/
# 2. 审查生成的 .sql 文件
bun db:migrate       # 应用迁移
```

### 添加 shadcn 组件

```bash
bunx shadcn@latest add table tabs avatar
```

---

## 6. 代码规范

### 6.1 ESLint（flat config）

项目使用 ESLint 9 的 **flat config**（`eslint.config.mjs`），继承 `eslint-config-next/core-web-vitals` 与 `eslint-config-next/typescript`。**不存在 `.eslintrc.json`**，lint 命令直接调用 `eslint`（不是 `next lint`，因 Next 16 已不推荐 `next lint`）。

```js
// eslint.config.mjs（节选）
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"]),
]);
```

```bash
bun run lint         # eslint
bun run typecheck    # tsc --noEmit
```

### 6.2 认证实现（bcryptjs，非 Bun.password）

密码哈希与 Session 实现集中在 `src/lib/auth.ts`：

```ts
import bcrypt from 'bcryptjs'
import crypto from 'node:crypto'

const BCRYPT_ROUNDS = 10

// 哈希
export async function hashPassword(plain: string) {
  return bcrypt.hash(plain, BCRYPT_ROUNDS)        // bcryptjs，cost 10
}

// 验证
export async function verifyPassword(plain: string, hash: string) {
  return bcrypt.compare(plain, hash)
}

// Session token：crypto.randomBytes 生成（不读取 SESSION_SECRET）
function generateToken() {
  return crypto.randomBytes(32).toString('hex')
}
```

`createSession` 将 token 写入 `sessions` 表并下发 cookie（`httpOnly`、`secure = NODE_ENV === 'production'`、`sameSite: 'lax'`、有效期 7 天）。`getCurrentUser` 通过 `sessions` join `users` 并校验 `expiresAt > now`；`requireAdmin` 在此基础上要求 `role === 'admin'`，否则 `redirect('/login')`。

> **关于 `SESSION_SECRET`**：`.env.example` 中声明了该变量，但当前 `src/lib/auth.ts` **并不读取它**——session token 完全由 `crypto.randomBytes` 随机生成并存入数据库校验。保留该变量仅作预留，请勿依赖其生效。

### 6.3 路由保护（proxy.ts）

Next.js 16 中，中间件文件名为 `proxy.ts`（不再是 `middleware.ts`）。本项目的 `src/proxy.ts` 仅在网络边界做粗粒度保护：匹配 `/admin/:path*` 与 `/api/admin/:path*`，若无 `session` cookie 则重定向 `/login?redirect=...`。细粒度的角色校验在 Server Component / Action 内通过 `requireAdmin()` 完成。

### 6.4 Server Component / Action

```tsx
// Server Component 默认 async，直接查 DB
export default async function ArticlesPage() {
  const posts = await getPublishedPosts()
  return <PostList posts={posts} />
}
```

数据变更统一走 `src/lib/actions/` 下的 `'use server'` 函数（按资源拆分文件），并在操作后通过 `revalidatePath` / `invalidate(tag)` 刷新缓存。

### 6.5 数据库查询分层

- 查询封装在 `src/lib/db/queries/`（按资源分文件），组件不直接写 SQL。
- Server Actions 在 `src/lib/actions/` 调用上述查询并组合业务逻辑。
- 缓存读写由 `src/lib/cache.ts` 统一封装；Redis 不可用时自动降级直连 DB（见 `src/lib/redis.ts`）。

### 6.6 内容渲染

正文渲染由 `src/lib/render.ts` 统一处理：

1. `looksLikeHtml` 判定内容是 HTML（wangEditor 产物）还是 Markdown；
2. Markdown 走 `marked` 解析，HTML 原样保留；
3. 全部经 `sanitize-html` 消毒（白名单标签/属性/样式，链接强制 `target=_blank rel=noopener noreferrer`）；
4. 代码块用 Shiki（rehype 管道，`dracula` 主题）做服务端高亮。

---

## 7. Git 工作流

| 分支 | 用途 |
|------|------|
| `main` | 生产，受保护，PR 合入 |
| `feature/*` | 功能 |
| `fix/*` | 修复 |

### Commit 规范（Conventional Commits）

```
<type>(<scope>): <subject>

feat(guestbook): 添加留言提交与审核
fix(auth): 修复登录态校验
docs(dev): 校正开发文档
```

---

## 8. 环境变量

### .env.example（提交到仓库）

```bash
# ===== 数据库 =====
DATABASE_URL=postgresql://blog:blog@localhost:5432/blog
DB_USER=blog
DB_PASSWORD=请改为强密码        # 生产由 compose 注入
DB_NAME=blog

# ===== 认证 =====
SESSION_SECRET=                # 预留（当前代码未读取，token 由 crypto.randomBytes 生成）
SETUP_COMPLETED=               # 首次引导完成后置 true（双保险）

# ===== 应用 =====
APP_URL=http://localhost:3000

# ===== Redis 缓存 =====
REDIS_URL=                     # 留空则不启用缓存（直连 DB）；生产注入 redis://redis:6379/0
REDIS_CACHE_TTL=300            # 秒，未设置则 300

# ===== 文件上传 =====
UPLOAD_DIR=./public/uploads    # 开发默认 public/uploads；生产指向持久卷 /app/data/uploads
MAX_UPLOAD_SIZE_MB=5

# ===== 邮件通知 =====
SMTP_HOST=                     # 留空则全部静默跳过（no-op）
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=
SMTP_PASSWORD=
SMTP_FROM=                     # 留空则用 SMTP_USER
SMTP_FROM_NAME=                # 留空则用站点名
SMTP_NOTIFY_TO=                # 留空则用 settings.socialLinks.email
```

### 规则

- `.env.local`：本地开发覆盖值（不提交）。`drizzle.config.ts` 会先读 `.env` 再用 `.env.local` 覆盖。
- 生产 `.env`：由 Docker `env_file` 挂载；`docker-compose.yml` 另用 `environment` 注入 `DATABASE_URL`、`REDIS_URL`、`UPLOAD_DIR=/app/data/uploads`。
- 仅 `NEXT_PUBLIC_*` 前缀变量会暴露到浏览器；`DATABASE_URL`、`DB_PASSWORD`、`SMTP_PASSWORD` 等绝不可加该前缀。
- **上传目录**：开发默认 `./public/uploads`（由 Next 静态服务直接访问）；生产用绝对路径 `/app/data/uploads`（持久卷，由 nginx 服务）。`upload.ts` 对绝对/相对路径分别处理，避免 `path.join` 拼接出 `/app/app/data/...` 的错误。

---

## 9. 数据库开发流程

```ts
// drizzle.config.ts
import { defineConfig } from 'drizzle-kit'
import { config } from 'dotenv'

config({ path: '.env' })
config({ path: '.env.local', override: true })

export default defineConfig({
  schema: './src/lib/db/schema.ts',
  out: './src/lib/db/migrations',
  dialect: 'postgresql',
  dbCredentials: { url: process.env.DATABASE_URL! },
  verbose: true,
  strict: true,
})
```

流程：改 `schema.ts` → `bun db:generate`（生成 SQL 到 `migrations/`）→ 审查 SQL → `bun db:migrate`（应用）→ 提交 `migrations/`。

> 本项目**没有插件扩展 schema 的机制**；所有表结构都在 `schema.ts` 中集中定义。

---

## 10. 调试

- React DevTools（浏览器扩展）
- `bun db:studio` 图形化查看数据
- Server Component / Action 里 `console.log` 输出到终端
- Drizzle 查询日志：实例化时启用 logger

> **测试**：项目当前**没有测试脚本与测试文件**（`package.json` 无 `test` 脚本）。CI 仅依赖 `bun run typecheck` 与 `bun run lint`。建议后续补充工具函数 / validators 的单元测试。

---

## 11. 常见问题

### Q：`bun --bun run dev` 和 `bun run dev` 有何区别？
A：`--bun` 强制用 Bun 运行时（而非 Node），通常更快。遇到不兼容时去掉 `--bun` 回退 Node。

### Q：为什么用 bcryptjs 而不是 Bun.password？
A：为保证密码哈希在 Node / Bun 等任意运行时下结果一致，统一使用 `bcryptjs`（`bcrypt.hash` / `bcrypt.compare`，cost 10）。

### Q：sharp 在 Bun 下报错？
A：Bun ≥ 1 已支持 sharp；`package.json` 已将 `sharp` 列入 `trustedDependencies` / `ignoreScripts`，确保 lockfile 正确安装。如仍报错，删除 `node_modules` 与 `bun.lock` 后重新 `bun install`。

### Q：Drizzle 连接池怎么配？
A：用 `postgres.js`（`src/lib/db/index.ts`）。自托管有常驻进程，可启用多连接（如 `max: 10`），无需像 Serverless 那样限制 `max: 1`。

### Q：引导页一直跳转？
A：检查 `users` 表是否有记录；或临时设 `SETUP_COMPLETED=true` 跳过检测。完成 setup 后该变量应置 `true`。

### Q：`SESSION_SECRET` 没生效？
A：当前代码**不读取** `SESSION_SECRET`，session token 由 `crypto.randomBytes(32).toString('hex')` 生成并写入 `sessions` 表校验。该环境变量目前仅作预留。

### Q：上传图片找不到？
A：开发期 `UPLOAD_DIR` 默认 `./public/uploads`，访问路径前缀 `/uploads`；生产环境必须设为绝对路径 `/app/data/uploads`（持久卷），并由 nginx 服务该目录。

### Q：lint 为什么是 `eslint` 而不是 `next lint`？
A：Next.js 16 + ESLint 9 flat config（`eslint.config.mjs`）下，`next lint` 已不推荐，脚本直接调用 `eslint`。

---

## 参考资源

- [Bun 文档](https://bun.sh/docs)
- [Next.js 16](https://nextjs.org/docs)
- [Drizzle ORM](https://orm.drizzle.team)
- [Tailwind CSS v4](https://tailwindcss.com)
- [shadcn/ui](https://ui.shadcn.com)
- [wangEditor-next](https://www.wangeditor.com/)
- [Shiki](https://shiki.style/)
- [sanitize-html](https://github.com/apostrophecms/sanitize-html)

---

*文档版本：v3.0 · 如实反映代码 · 最后更新 2026-06-18*
