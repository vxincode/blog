# 开发文档 (Development Guide)

> 个人博客全栈应用 · 开发者指南 v2
> 技术栈：Next.js 15 · React 19 · Drizzle ORM · PostgreSQL · Tailwind CSS v4 · **Bun**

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
10. [插件与主题开发入口](#10-插件与主题开发入口)
11. [调试与测试](#11-调试与测试)
12. [常见问题](#12-常见问题)

---

## 1. 技术栈总览

| 层级 | 技术 | 版本 | 用途 |
|------|------|------|------|
| 运行时 | **Bun** | ≥ 1.1 | JS 运行时 + 包管理 + 打包（替代 Node + pnpm） |
| 框架 | Next.js | 15.x | 全栈框架（App Router，SSR 优先） |
| UI 库 | React | 19.x | Server Components + Actions |
| 语言 | TypeScript | 5.x | 类型安全 |
| ORM | Drizzle ORM | ≥ 0.36 | 类型安全数据库访问 |
| 数据库 | PostgreSQL | 16 | 关系型（Docker 容器） |
| 样式 | Tailwind CSS | v4 | CSS-first 配置（`@theme`） |
| 组件库 | shadcn/ui | latest | 可复制组件（Radix） |
| 认证 | **自实现**（用户名/密码） | - | bcrypt + session cookie（非 Auth.js） |
| 密码哈希 | **`Bun.password`** | 内置 | bcrypt 原生支持 |
| 内容 | MDX | latest | Markdown 增强 |
| 校验 | Zod | ≥ 3.x | 运行时数据校验 |
| 图片处理 | sharp | latest | 上传缩略图 |
| 图标 | Lucide React | latest | SVG 图标 |
| 部署 | **Docker Compose** | - | app + postgres + nginx |

### 为什么用 Bun

- **快**：`bun install` 比 pnpm 快 2-5 倍；启动比 Node 快 2-4 倍
- **一体化**：运行时 + 包管理 + 打包 + 测试，少装工具
- **原生 bcrypt**：`Bun.password.hash/verify` 开箱即用，无需额外依赖
- **兼容**：Node API 兼容性已很高，Next.js / Drizzle / sharp 均可运行

---

## 2. 环境要求

### 必需

```bash
# 检查版本
bun --version    # 应 ≥ 1.1
git --version
docker --version        # 部署用，开发可选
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

**方式 A：Docker（推荐）**
```bash
docker compose up -d postgres   # 用项目根目录的 docker-compose.yml
```

**方式 B：本地安装** PostgreSQL 16。

### 编辑器

VS Code + 扩展：ESLint、Prettier、Tailwind CSS IntelliSense、PostCSS syntax。

---

## 3. 项目初始化

### 3.1 创建项目

```bash
cd D:\code
bunx create-next-app@latest blog --typescript --tailwind --eslint --app --src-dir --import-alias "@/*"
cd blog
```

选项：TypeScript ✅ / ESLint ✅ / Tailwind ✅ / `src/` ✅ / App Router ✅ / import alias `@/*` ✅ / Turbopack ✅

### 3.2 安装核心依赖（bun）

```bash
# 数据库
bun add drizzle-orm postgres
bun add -D drizzle-kit

# UI 组件
bunx shadcn@latest init
bunx shadcn@latest add button card input label textarea badge dialog dropdown-menu table tabs avatar separator select tooltip sonner

# 校验与表单
bun add zod react-hook-form @hookform/resolvers

# 内容
bun add @next/mdx @mdx-js/loader @mdx-js/react @types/mdx

# 图片处理
bun add sharp

# 工具库
bun add date-fns lucide-react slugify
bun add -D @types/slugify prettier prettier-plugin-tailwindcss
```

> **注意**：不再使用 `next-auth` / `@auth/drizzle-adapter` / `@simplewebauthn/*`（认证自实现）。不再使用 `bcrypt` 包（用 `Bun.password`）。

### 3.3 package.json scripts

```jsonc
{
  "scripts": {
    "dev": "next dev --turbopack",
    "dev:bun": "bun --bun run dev",        // 用 Bun 原生跑（更快）
    "build": "next build",
    "start": "next start",
    "lint": "next lint",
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
│   ├── app/                          # App Router
│   │   ├── (public)/                 # 公开访客页面
│   │   │   ├── layout.tsx
│   │   │   ├── page.tsx              # 首页
│   │   │   ├── diary/                # 日记
│   │   │   ├── gallery/              # 相册
│   │   │   ├── archive/              # 归档
│   │   │   ├── friends/              # 友邻
│   │   │   ├── guestbook/            # 留言本
│   │   │   ├── about/                # 关于我
│   │   │   └── category/[slug]/      # 分类
│   │   ├── (auth)/                   # 认证路由组
│   │   │   ├── login/
│   │   │   └── setup/                # 引导初始化页
│   │   ├── (admin)/                  # 后台（需登录）
│   │   │   └── admin/
│   │   ├── api/                      # Route Handlers
│   │   │   ├── auth/                 # 登录/登出/session
│   │   │   ├── setup/                # 引导初始化
│   │   │   ├── upload/
│   │   │   ├── revalidate/
│   │   │   └── plugin/               # 插件动态路由
│   │   ├── sitemap.ts                # 动态 sitemap
│   │   ├── robots.ts                 # robots.txt
│   │   ├── layout.tsx
│   │   └── globals.css
│   ├── components/
│   │   ├── ui/                       # shadcn/ui
│   │   ├── layout/                   # 默认布局组件（可被主题覆盖）
│   │   ├── diary/ gallery/ admin/ shared/
│   ├── lib/
│   │   ├── db/
│   │   │   ├── schema.ts
│   │   │   ├── index.ts              # db client（Bun 适配）
│   │   │   ├── queries/              # 分模块查询
│   │   │   └── migrations/
│   │   ├── auth.ts                   # 用户名密码认证
│   │   ├── setup.ts                  # 引导初始化判断
│   │   ├── seo.ts                    # SEO 元数据生成
│   │   ├── upload.ts
│   │   ├── plugins/                  # 插件引擎
│   │   │   ├── loader.ts             # 编译期加载
│   │   │   ├── runtime.ts            # 运行期 hook 调度
│   │   │   ├── store.ts              # plugin_storage KV
│   │   │   └── types.ts              # Hook 类型定义
│   │   ├── theme/                    # 主题引擎
│   │   │   └── index.ts              # 解析当前主题
│   │   ├── validators/
│   │   └── utils.ts
│   ├── hooks/
│   └── middleware.ts                 # 认证 + setup 守卫
├── plugins/                          # 本地插件
│   └── my-plugin/
├── themes/                           # 主题
│   └── inkstone/
├── plugins.config.ts                 # 插件注册表
├── themes.config.ts                  # 主题配置（当前主题）
├── public/
├── data/uploads/                     # 上传图片（gitignore，持久卷）
├── docker-compose.yml                # 部署编排
├── Dockerfile                        # Bun 多阶段构建
├── nginx.conf                        # 反代配置
├── drizzle.config.ts
├── next.config.ts
├── .env.example
└── package.json
```

### 命名规范

| 类型 | 规范 | 示例 |
|------|------|------|
| 组件文件 | PascalCase | `PostCard.tsx` |
| 工具/配置 | kebab/camelCase | `db-client.ts` |
| 路由文件 | Next 约定 | `page.tsx`, `layout.tsx` |
| 目录 | kebab-case | `guestbook/` |
| 组件/类型 | PascalCase | `PostCard`, `Post` |
| 函数/变量 | camelCase | `getPostById` |
| 常量 | UPPER_SNAKE | `MAX_UPLOAD_SIZE` |
| DB 表 | snake_case 复数 | `posts`, `guestbook_messages` |
| DB 列 | snake_case | `created_at` |

---

## 5. 开发工作流

### 日常开发

```bash
# 启动开发服务器
bun dev              # 或 bun run dev:bun（Bun 原生，更快）

# 启动本地数据库
docker compose up -d postgres

# 查看数据
bun db:studio
```

### 首次启动注意

数据库迁移后，`user` 表为空，应用会**自动进入引导初始化模式**——访问任意页面重定向到 `/setup`，设置管理员账号。详见 [架构文档](../architecture/ARCHITECTURE.md) 第 6 节。

### Schema 变更

```bash
# 1. 修改 src/lib/db/schema.ts
bun db:generate      # 生成迁移 SQL
# 2. 审查 .sql 文件
bun db:migrate       # 应用
```

### 添加 shadcn 组件

```bash
bunx shadcn@latest add table tabs avatar
```

---

## 6. 代码规范

### 6.1 ESLint + Prettier

```jsonc
// .eslintrc.json
{ "extends": ["next/core-web-vitals", "next/typescript"] }
```

```jsonc
// .prettierrc
{
  "semi": false, "singleQuote": true, "tabWidth": 2,
  "trailingComma": "es5", "printWidth": 100,
  "plugins": ["prettier-plugin-tailwindcss"]
}
```

### 6.2 认证相关（Bun 特性）

```typescript
// 密码哈希：用 Bun.password（原生 bcrypt，无需装包）
import { db } from '@/lib/db'
import { users } from '@/lib/db/schema'

const hash = await Bun.password.hash(plainPassword, { algorithm: 'bcrypt', cost: 10 })
await db.insert(users).values({ username, email, passwordHash: hash })

// 验证
const valid = await Bun.password.verify(plainPassword, user.passwordHash)
```

### 6.3 Server Component / Action

```typescript
// Server Component 默认 async，直接查 DB
export default async function DiaryPage() {
  const posts = await getPublishedPosts()
  return <PostList posts={posts} />
}

// Server Action 做数据变更
'use server'
export async function submitGuestbook(formData: FormData) {
  const parsed = guestbookSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { error: parsed.error.flatten().fieldErrors }
  await db.insert(guestbookMessages).values({ ...parsed.data, status: 'pending' })
  revalidatePath('/guestbook')
}
```

### 6.4 数据库查询分层

```typescript
// 查询封装在 lib/db/queries/，不在组件里直接写 SQL
// src/lib/db/queries/posts.ts
export async function getPublishedPosts(limit = 10) {
  return db.select().from(posts)
    .where(eq(posts.status, 'published'))
    .orderBy(desc(posts.publishedAt)).limit(limit)
}
```

---

## 7. Git 工作流

### 分支

| 分支 | 用途 |
|------|------|
| `main` | 生产，受保护，PR 合入 |
| `feature/*` | 功能 |
| `fix/*` | 修复 |

### Commit 规范（Conventional Commits）

```
<type>(<scope>): <subject>

feat(guestbook): 添加留言提交与审核
fix(auth): 修复登录限流未生效
docs(plugin): 补充插件 Hook 文档
```

---

## 8. 环境变量

### .env.example（提交）

```bash
# 数据库
DATABASE_URL=postgresql://blog:blog@localhost:5432/blog

# 认证
SESSION_SECRET=                       # bun -e "console.log(crypto.randomUUID()+crypto.randomUUID())"
SETUP_COMPLETED=                      # 首次引导完成后置 true（双保险）

# 应用
APP_URL=http://localhost:3000

# 上传
UPLOAD_DIR=./data/uploads
MAX_UPLOAD_SIZE_MB=5
```

### 规则

- `.env.local`：本地开发（不提交）
- 生产 `.env`：服务器挂载（Docker env_file）
- `NEXT_PUBLIC_*` 才暴露浏览器
- **`SESSION_SECRET`、`DATABASE_URL` 绝不加 `NEXT_PUBLIC_` 前缀**

---

## 9. 数据库开发流程

```typescript
// drizzle.config.ts
import { defineConfig } from 'drizzle-kit'
export default defineConfig({
  schema: './src/lib/db/schema.ts',
  out: './src/lib/db/migrations',
  dialect: 'postgresql',
  dbCredentials: { url: process.env.DATABASE_URL! },
  verbose: true, strict: true,
})
```

流程：改 schema → `bun db:generate` → 审查 SQL → `bun db:migrate` → 提交 migrations/。

> **插件扩展字段**：插件用 `extendSchema` Hook 在构建期合并到 schema，生成独立迁移。详见 [插件开发文档](../plugins/PLUGIN_DEV.md)。

---

## 10. 插件与主题开发入口

> 详细指南见 [插件开发文档](../plugins/PLUGIN_DEV.md) 和 [主题开发文档](../themes/THEME_DEV.md)。本节是快速入口。

### 插件：在 `plugins.config.ts` 注册

```typescript
// plugins.config.ts
import type { PluginConfig } from '@/lib/plugins/types'
import myPlugin from './plugins/my-plugin'

export default [myPlugin] satisfies PluginConfig[]
```

### 主题：在 `themes.config.ts` 指定

```typescript
// themes.config.ts
import inkstone from './themes/inkstone/theme.config'
export const currentTheme = 'inkstone'
export const resolvedTheme = inkstone
```

新建插件/主题脚手架：

```bash
# 插件（手动创建目录，或用脚手架脚本）
mkdir -p plugins/my-plugin
# 主题
mkdir -p themes/my-theme/{layouts,components}
```

---

## 11. 调试与测试

### 调试

- React DevTools（浏览器扩展）
- `bun db:studio` 图形化看数据
- Server Component / Action 里 `console.log` 输出到终端
- Drizzle 查询日志：`drizzle(client, { logger: dev })`

### 测试

```bash
bun test            # Bun 内置测试运行器（Vitest 兼容语法）
bun run typecheck   # 类型检查
bun run lint
```

| 类型 | 工具 | 范围 |
|------|------|------|
| 类型检查 | `tsc --noEmit` | CI 必跑 |
| 单元测试 | `bun test` | 工具函数、validators |
| E2E（可选） | Playwright | 关键流程 |

---

## 12. 常见问题

### Q: `bun --bun run dev` 和 `bun run dev` 区别？
A: `--bun` 强制用 Bun 运行时（而非 Node），更快。部分不兼容时去掉 `--bun` 回退 Node。

### Q: sharp 在 Bun 下报错？
A: Bun ≥ 1.1 已支持 sharp。如报错，`bun add sharp --backend=copyfile` 或确保 lockfile 更新。

### Q: Drizzle 在 Bun 下连接池怎么配？
A: 用 postgres.js，`max: 10`（自托管有常驻进程，可多连接，不像 Serverless 要 `max:1`）。

### Q: 引导页一直跳转？
A: 检查 `user` 表是否有记录；或设 `SETUP_COMPLETED=true` 跳过检测。完成 setup 后该变量应置 true。

### Q: 中文 slug？
A: 让管理员手动填英文 slug，保证 URL 稳定且利于 SEO。

### Q: Docker 构建慢？
A: 用多阶段构建 + `.dockerignore` 排除 `node_modules` `.next`；利用层缓存。

---

## 参考资源

- [Bun 文档](https://bun.sh/docs)
- [Next.js 15](https://nextjs.org/docs)
- [Drizzle ORM](https://orm.drizzle.team)
- [Tailwind v4](https://tailwindcss.com)
- [shadcn/ui](https://ui.shadcn.com)
