# 设计与架构文档 (Design & Architecture)

> 个人博客全栈应用 · 系统设计 v2
> 技术栈：Next.js 15 · React 19 · Drizzle ORM · PostgreSQL · Tailwind CSS v4 · **Bun** · **Docker Compose**
>
> v2 重大变更：运行时改 Bun、自托管 Docker、用户名/密码认证 + 引导初始化、新增插件与主题系统、SEO 强化。

---

## 目录

1. [系统概览](#1-系统概览)
2. [功能需求](#2-功能需求)
3. [架构分层](#3-架构分层)
4. [数据模型设计](#4-数据模型设计)
5. [认证与授权](#5-认证与授权)
6. [引导初始化（Setup Wizard）](#6-引导初始化setup-wizard)
7. [插件系统架构](#7-插件系统架构)
8. [主题系统架构](#8-主题系统架构)
9. [文件存储设计](#9-文件存储设计)
10. [SEO 与搜索引擎收录](#10-seo-与搜索引擎收录)
11. [缓存策略](#11-缓存策略)
12. [安全设计](#12-安全设计)
13. [模块划分](#13-模块划分)
14. [部署架构（Docker Compose）](#14-部署架构docker-compose)

---

## 1. 系统概览

### 1.1 产品定位

可扩展的个人博客：博主单方面发布内容，访客匿名浏览与互动。核心价值是**记录与表达**，并通过**插件/主题系统**支持二次扩展与个性化外观。

### 1.2 用户角色

| 角色 | 访问范围 | 认证方式 |
|------|---------|---------|
| **访客**（匿名） | 公开页面；可提交留言/友邻申请 | 无需登录 |
| **管理员**（博主） | 全部公开页面 + 后台管理 | 用户名 + 密码（首次经引导页创建） |

### 1.3 设计原则

- **Server-First**：默认 Server Component，交互处降级 Client Component
- **类型安全贯穿**：DB schema → API → 组件，全链路 TypeScript
- **可扩展优先**：核心功能精简，扩展能力通过插件 Hook 暴露
- **主题与逻辑解耦**：内容数据结构固定，外观与布局由主题决定
- **SEO 内建**：SSR + 结构化数据 + sitemap 从架构层保障收录

---

## 2. 功能需求

### 2.1 核心功能矩阵

| 模块 | 访客可见 | 访客可提交 | 管理员管理 | 存储 |
|------|:-------:|:---------:|:---------:|:-------:|
| **首页** | ✅ | - | - | 动态聚合 |
| **日记** | ✅ | - | ✅ CRUD | DB |
| **相册** | ✅ | - | ✅ CRUD+上传 | DB + 文件 |
| **归档** | ✅ | - | 自动 | 派生 |
| **分类** | ✅ | - | ✅ CRUD | DB |
| **页面** | ✅ | - | ✅ CRUD | DB / MDX |
| **关于我** | ✅ | - | ✅ 编辑 | DB |
| **友邻** | ✅ | ✅ 申请 | ✅ 审核 | DB |
| **留言本** | ✅ | ✅ 留言 | ✅ 审核 | DB |

### 2.2 扩展能力（由架构提供，非内置功能）

| 能力 | 提供方 | 说明 |
|------|--------|------|
| 自定义导航项 | 插件 Hook | `registerNavItems` |
| 文章渲染增强 | 插件 Hook | `onRenderPost` |
| 首页/侧边栏区块 | 插件 Hook | `registerWidgets` |
| 自定义 API 路由 | 插件 Hook | `registerApiRoutes` |
| 扩展数据字段 | 插件 Hook | `extendSchema` |
| 外观/布局替换 | 主题 | token + 布局模板 |

### 2.3 非功能需求

| 维度 | 目标 |
|------|------|
| 性能 | LCP < 2s；SSR 首屏直出 |
| SEO | Google/Bing 可收录；结构化数据通过 Rich Results 测试 |
| 可访问性 | WCAG 2.1 AA |
| 可扩展 | 新增插件不改核心代码 |
| 可移植 | Docker Compose 一键部署，数据可备份迁移 |

---

## 3. 架构分层

### 3.1 整体架构图

```
┌─────────────────────────────────────────────────────────┐
│                      浏览器 / 爬虫                         │
│  ┌──────────┐  ┌──────────┐  ┌───────────────────────┐ │
│  │ React 19 │  │ Server   │  │ Server Components     │ │
│  │ (交互层)  │  │ Actions  │◀─│ (SSR 渲染，含 SEO)    │ │
│  └────┬─────┘  └────┬─────┘  └───────────┬───────────┘ │
└───────┼─────────────┼────────────────────┼─────────────┘
        │             │ (HTTP)              │
        ▼             ▼                     ▼
┌─────────────────────────────────────────────────────────┐
│              Next.js 15 (App Router) · Bun 运行时        │
│                                                          │
│  ┌─────────────────────────────────────────────────┐    │
│  │  Route Handlers (api/)                          │    │
│  │  · /api/upload · /api/auth · /api/revalidate    │    │
│  │  · + 插件注册的路由                              │    │
│  └──────────────────────┬──────────────────────────┘    │
│                          │                               │
│  ┌─────────────────────────────────────────────────┐    │
│  │  Plugin Engine (lib/plugins/)                   │    │
│  │  · 编译时收集 hooks → 注入到各层                 │    │
│  │  · 生命周期：onInit/onBuild/onRenderPost/...    │    │
│  └──────────┬────────────────────────┬─────────────┘    │
│             │                        │                   │
│  ┌──────────▼─────────┐  ┌──────────▼──────────┐        │
│  │  Service / Data    │  │  Auth               │        │
│  │  (Drizzle + PG)    │  │  · 用户名密码       │        │
│  │  · + 插件扩展字段  │  │  · bcrypt 哈希      │        │
│  └──────────┬─────────┘  │  · session cookie   │        │
│             │            └─────────────────────┘        │
│  ┌──────────▼──────────────────────────────────┐        │
│  │  Theme Engine (lib/theme/)                  │        │
│  │  · 读取当前主题的 tokens + layouts          │        │
│  │  · 渲染时注入设计变量                        │        │
│  └──────────────────────────────────────────────┘        │
│                                                          │
│  ┌──────────────────────────────────────────────┐        │
│  │  Storage: ./data/uploads (持久卷)            │        │
│  └──────────────────────────────────────────────┘        │
└─────────────────────────────────────────────────────────┘
        │
        ▼
┌───────────────────┐
│  PostgreSQL 16    │  (Docker 容器，同 compose)
└───────────────────┘
```

### 3.2 分层职责

| 层 | 位置 | 职责 | 规则 |
|----|------|------|------|
| **表现层** | `app/*/page.tsx`, `components/` | 渲染、交互 | 不直连 DB |
| **主题层** | `themes/<name>/` | 设计 token + 布局模板 | 不含业务逻辑 |
| **插件层** | `lib/plugins/`, `plugins/*` | 扩展能力 | 通过 Hook 注入，不改核心 |
| **接口层** | `app/api/*/route.ts` | HTTP 端点 | 仅传输，无业务 |
| **服务层** | `lib/services/` | 业务编排 | 编排 data + 外部 |
| **数据层** | `lib/db/` | CRUD | 纯数据，无 HTTP |

### 3.3 渲染策略（SEO 友好）

| 页面 | 渲染 | 理由 |
|------|------|------|
| 公开内容页（日记/相册/归档/页面） | **SSR**（按需 + 缓存） | 自托管无缓存成本，SSR 利于爬虫即时拿到完整 HTML |
| 日记详情 | SSR + `generateStaticParams` 预生成 | 已发布内容预渲染，兼顾性能与收录 |
| 留言本、友邻 | SSR（动态） | 实时提交，需最新 |
| 后台 | SSR + 认证守卫 | 个人化 |

> 爬虫访问时返回完整 SSR HTML（非客户端水合后的空壳），这是收录关键。

---

## 4. 数据模型设计

### 4.1 ER 概览

```
┌─────────┐    ┌──────────┐    ┌──────────────┐    ┌─────────────┐
│ users   │    │ sessions │    │  posts       │    │ categories  │
│(管理员) │    │ (会话)   │    │  (日记)      │    │ (分类)      │
└─────────┘    └──────────┘    └──────┬───────┘    └──────┬──────┘
                                      │ N:M               │ N:M
                                ┌─────┴──────┐     ┌───────┴──────┐
                                │ post_tags  │     │post_category │
                                │ post_meta  │     └──────────────┘
                                └────────────┘
   ┌──────────┐  ┌────────┐  ┌──────────┐  ┌──────────────┐  ┌──────────┐
   │ albums   │─1│photos  │  │ pages    │  │friends       │  │friend_   │
   │(相册)    │N│(照片)  │  │(自定义页)│  │(友邻)        │  │requests  │
   └──────────┘  └────────┘  └──────────┘  └──────────────┘  └──────────┘
   ┌──────────────────┐  ┌──────────────┐  ┌──────────────┐
   │guestbook_        │  │site_settings │  │ plugin_      │
   │messages(留言)    │  │(站点设置)    │  │ storage(插件)│
   └──────────────────┘  └──────────────┘  └──────────────┘
```

### 4.2 核心 Schema

```typescript
// src/lib/db/schema.ts
import {
  pgTable, uuid, text, timestamp, integer, boolean,
  varchar, jsonb, pgEnum, index, uniqueIndex, serial,
} from 'drizzle-orm/pg-core'

// ==================== 用户与会话 ====================

export const users = pgTable('user', {
  id: uuid('id').defaultRandom().primaryKey(),
  username: varchar('username', { length: 50 }).notNull().unique(),   // 登录名
  email: varchar('email', { length: 100 }).notNull().unique(),
  passwordHash: text('password_hash').notNull(),                       // bcrypt
  name: varchar('name', { length: 100 }),                              // 显示名
  avatar: text('avatar'),
  bio: text('bio'),
  role: varchar('role', { length: 20 }).default('admin').notNull(),   // 'admin'
  emailVerifiedAt: timestamp('email_verified_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

export const sessions = pgTable('session', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  token: varchar('token', { length: 64 }).notNull().unique(),          // 随机 token，存 cookie
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, (t) => ({
  tokenIdx: uniqueIndex('session_token_idx').on(t.token),
  userIdx: index('session_user_idx').on(t.userId),
}))

// 密码重置令牌（邮箱找回密码用）
export const passwordResets = pgTable('password_reset', {
  id: uuid('id').defaultRandom().primaryKey(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  token: varchar('token', { length: 64 }).notNull().unique(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  usedAt: timestamp('used_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

// ==================== 内容：日记 ====================

export const postStatusEnum = pgEnum('post_status', ['draft', 'published', 'archived'])

export const posts = pgTable('post', {
  id: uuid('id').defaultRandom().primaryKey(),
  title: varchar('title', { length: 200 }).notNull(),
  slug: varchar('slug', { length: 200 }).notNull().unique(),
  excerpt: text('excerpt'),
  content: text('content').notNull(),                       // MDX
  coverImage: text('cover_image'),
  status: postStatusEnum('status').default('draft').notNull(),
  isPinned: boolean('is_pinned').default(false).notNull(),
  viewCount: integer('view_count').default(0).notNull(),
  // SEO 字段
  seoTitle: varchar('seo_title', { length: 200 }),
  seoDescription: varchar('seo_description', { length: 300 }),
  canonicalUrl: text('canonical_url'),
  publishedAt: timestamp('published_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
}, (t) => ({
  statusIdx: index('post_status_idx').on(t.status),
  publishedIdx: index('post_published_idx').on(t.publishedAt),
  slugIdx: uniqueIndex('post_slug_idx').on(t.slug),
}))

// ==================== 分类与标签 ====================

export const categories = pgTable('category', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: varchar('name', { length: 50 }).notNull(),
  slug: varchar('slug', { length: 50 }).notNull().unique(),
  description: text('description'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

export const tags = pgTable('tag', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: varchar('name', { length: 50 }).notNull(),
  slug: varchar('slug', { length: 50 }).notNull().unique(),
})

export const postCategories = pgTable('post_category', {
  postId: uuid('post_id').notNull().references(() => posts.id, { onDelete: 'cascade' }),
  categoryId: uuid('category_id').notNull().references(() => categories.id, { onDelete: 'cascade' }),
}, (t) => ({ pk: uniqueIndex('post_category_pk').on(t.postId, t.categoryId) }))

export const postTags = pgTable('post_tag', {
  postId: uuid('post_id').notNull().references(() => posts.id, { onDelete: 'cascade' }),
  tagId: uuid('tag_id').notNull().references(() => tags.id, { onDelete: 'cascade' }),
}, (t) => ({ pk: uniqueIndex('post_tag_pk').on(t.postId, t.tagId) }))

// ==================== 相册 ====================

export const albums = pgTable('album', {
  id: uuid('id').defaultRandom().primaryKey(),
  title: varchar('title', { length: 200 }).notNull(),
  description: text('description'),
  coverPhotoId: uuid('cover_photo_id'),
  status: postStatusEnum('status').default('draft').notNull(),
  publishedAt: timestamp('published_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
})

export const photos = pgTable('photo', {
  id: uuid('id').defaultRandom().primaryKey(),
  albumId: uuid('album_id').notNull().references(() => albums.id, { onDelete: 'cascade' }),
  url: text('url').notNull(),
  thumbnailUrl: text('thumbnail_url'),
  width: integer('width'),
  height: integer('height'),
  caption: text('caption'),
  sortOrder: integer('sort_order').default(0).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, (t) => ({ albumIdx: index('photo_album_idx').on(t.albumId) }))

// ==================== 自定义页面 ====================

export const pages = pgTable('page', {
  id: uuid('id').defaultRandom().primaryKey(),
  title: varchar('title', { length: 200 }).notNull(),
  slug: varchar('slug', { length: 200 }).notNull().unique(),
  content: text('content').notNull(),
  status: postStatusEnum('status').default('draft').notNull(),
  showInNav: boolean('show_in_nav').default(false).notNull(),
  sortOrder: integer('sort_order').default(0).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
})

// ==================== 互动：留言本 ====================

export const moderationStatusEnum = pgEnum('moderation_status', ['pending', 'approved', 'rejected'])

export const guestbookMessages = pgTable('guestbook_message', {
  id: uuid('id').defaultRandom().primaryKey(),
  nickname: varchar('nickname', { length: 50 }).notNull(),
  email: varchar('email', { length: 100 }),
  content: text('content').notNull(),
  status: moderationStatusEnum('status').default('pending').notNull(),
  ipHash: varchar('ip_hash', { length: 64 }),
  userAgent: text('user_agent'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
}, (t) => ({
  statusIdx: index('guestbook_status_idx').on(t.status),
  createdIdx: index('guestbook_created_idx').on(t.createdAt),
}))

// ==================== 互动：友邻 ====================

export const friends = pgTable('friend', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: varchar('name', { length: 100 }).notNull(),
  url: text('url').notNull(),
  avatar: text('avatar'),
  description: text('description'),
  sortOrder: integer('sort_order').default(0).notNull(),
  isVisible: boolean('is_visible').default(true).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

export const friendRequests = pgTable('friend_request', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: varchar('name', { length: 100 }).notNull(),
  url: text('url').notNull(),
  avatar: text('avatar'),
  description: text('description'),
  email: varchar('email', { length: 100 }),
  status: moderationStatusEnum('status').default('pending').notNull(),
  ipHash: varchar('ip_hash', { length: 64 }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
})

// ==================== 站点设置（单行）====================

export const siteSettings = pgTable('site_setting', {
  id: integer('id').primaryKey().default(1),
  siteName: varchar('site_name', { length: 100 }).notNull(),
  siteDescription: text('site_description'),
  authorName: varchar('author_name', { length: 100 }),
  authorBio: text('author_bio'),
  authorAvatar: text('author_avatar'),
  socialLinks: jsonb('social_links'),
  footerText: text('footer_text'),
  // SEO 全局
  seoKeywords: text('seo_keywords'),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
})

// ==================== 插件存储（KV，供插件存配置/状态）====================

export const pluginStorage = pgTable('plugin_storage', {
  id: serial('id').primaryKey(),
  pluginName: varchar('plugin_name', { length: 100 }).notNull(),
  key: varchar('key', { length: 200 }).notNull(),
  value: jsonb('value'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
}, (t) => ({
  pluginKeyIdx: uniqueIndex('plugin_storage_key_idx').on(t.pluginName, t.key),
}))
```

> 插件若需扩展**表结构**（新增字段而非新表），通过 `extendSchema` Hook 在构建期合并到主 schema，详见 [插件开发文档](../plugins/PLUGIN_DEV.md)。

---

## 5. 认证与授权

### 5.1 认证机制：用户名 + 密码

```
登录流程：
  POST /login { username, password }
    → 查 user 表 by username
    → Bun.password.verify(明文, user.passwordHash)  // bcrypt
    → 通过：创建 session，写 HttpOnly cookie
    → 失败：返回错误，不泄露具体原因
```

- **密码哈希**：`Bun.password.hash(plain, { algorithm: 'bcrypt', cost: 10 })`，Bun 原生支持
- **Session**：DB 存储（`sessions` 表），cookie 存随机 token，HttpOnly + Secure + SameSite=Lax
- **过期**：默认 7 天，可续期

### 5.2 权限守卫

```typescript
// src/lib/auth.ts
import { cookies } from 'next/headers'
import { db } from '@/lib/db'
import { sessions, users } from '@/lib/db/schema'
import { eq, and, gt } from 'drizzle-orm'

export async function getCurrentUser() {
  const token = cookies().get('session')?.value
  if (!token) return null
  const [row] = await db
    .select({ user: users, session: sessions })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(and(eq(sessions.token, token), gt(sessions.expiresAt, new Date())))
    .limit(1)
  return row?.user ?? null
}

export async function requireAdmin() {
  const user = await getCurrentUser()
  if (!user || user.role !== 'admin') {
    redirect('/login')
  }
  return user
}
```

### 5.3 中间件保护后台

```typescript
// src/middleware.ts
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

const PROTECTED = ['/admin', '/api/admin']

export async function middleware(req: NextRequest) {
  const isProtected = PROTECTED.some(p => req.nextUrl.pathname.startsWith(p))
  if (!isProtected) return NextResponse.next()

  const token = req.cookies.get('session')?.value
  if (!token) return NextResponse.redirect(new URL('/login', req.url))

  // 校验 session 有效性（查 DB，轻量）
  const valid = await verifySession(token)
  if (!valid) return NextResponse.redirect(new URL('/login', req.url))

  return NextResponse.next()
}

export const config = { matcher: ['/admin/:path*', '/api/admin/:path*'] }
```

---

## 6. 引导初始化（Setup Wizard）

### 6.1 流程

```
应用首次启动 / 数据库迁移后
       │
       ▼
每次请求检查：user 表是否有记录？
       │
       ├── 有 → 正常运行
       │
       └── 无 → 除 /setup 和 /api/setup 外，所有路由重定向到 /setup
                │
                ▼
          /setup 引导页（多步表单）：
            步骤 1：站点信息（站名、描述、博主昵称）
            步骤 2：管理员账号（用户名、邮箱、密码、确认密码）
            步骤 3：（可选）基础配置（时区、语言）
                │
                ▼
          POST /api/setup
            → 校验 user 表仍为空（防重放）
            → bcrypt 哈希密码
            → 创建 admin user + 写 site_settings
            → 创建 session 自动登录
            → 重定向 /admin
```

### 6.2 实现要点

- **安全前提**：`/setup` 和 `/api/setup` 必须**校验数据库无管理员**才允许执行，否则 403。防止部署后被恶意访问重置
- 引导页是公开页面（无需认证，因为还没有账号）
- 完成 setup 后建议在环境变量加 `SETUP_COMPLETED=true` 作为双保险（可选）
- middleware 中加入：若 `isSetupRequired()` 为真，除白名单路由外全部 302 到 `/setup`

```typescript
// src/lib/setup.ts
import { db } from '@/lib/db'
import { users } from '@/lib/db/schema'

export async function isSetupRequired() {
  if (process.env.SETUP_COMPLETED === 'true') return false
  const [u] = await db.select({ id: users.id }).from(users).limit(1)
  return !u
}
```

---

## 7. 插件系统架构

### 7.1 模型：编译时集成

```
plugins.config.ts          # 根配置：注册启用的插件
  ├─ import 插件包
  └─ 导出 plugins 数组
        │
        ▼
构建期 (lib/plugins/loader.ts)
  ├─ 收集每个插件的 hooks
  ├─ 合并到全局 Hook 注册表
  ├─ 合并插件扩展的 schema（extendSchema）
  └─ 生成类型（可选 .d.ts）
        │
        ▼
运行期 (lib/plugins/runtime.ts)
  ├─ onInit：应用启动时调用
  ├─ 渲染时按需调用各 hook（onRenderPost 等）
  └─ API 路由按注册表分发
```

### 7.2 插件结构

```
plugins/my-plugin/             # 或 npm 包 @blog/plugin-xxx
  ├─ plugin.config.ts          # 插件清单（名/版本/依赖）
  ├─ index.ts                  # 入口：导出 hooks
  ├─ components/               # 可注入的 UI 组件
  ├─ server/                   # 服务端逻辑（API handler、extendSchema）
  └─ README.md                 # 说明
```

### 7.3 Hook API 一览

| Hook | 调用时机 | 用途 | 位置 |
|------|---------|------|------|
| `onInit` | 应用启动 | 初始化数据、注册定时任务 | server |
| `onBuild` | 构建期 | 生成静态资源、校验配置 | build |
| `extendSchema` | 构建期 | 扩展 DB schema（加字段） | build |
| `registerApiRoutes` | 启动期 | 注册 `/api/plugin/<name>/*` 路由 | server |
| `registerNavItems` | 渲染期 | 往导航加菜单项 | both |
| `registerWidgets` | 渲染期 | 往首页/侧边栏区块加组件 | both |
| `onRenderPost` | 渲染日记时 | 改写/增强文章内容 | server |
| `onUserCreated` | 用户创建后 | 发欢迎邮件等 | server |
| `onGuestbookSubmit` | 留言提交后 | 反垃圾、通知 | server |

> 完整 Hook 签名与示例见 [插件开发文档](../plugins/PLUGIN_DEV.md)。

### 7.4 插件注册示例

```typescript
// plugins.config.ts
import type { PluginConfig } from './src/lib/plugins/types'
import seoPlugin from './plugins/seo-plus'
import commentPlugin from '@blog/plugin-comments'

export default [
  seoPlugin,
  commentPlugin,
] satisfies PluginConfig[]
```

### 7.5 插件存储

插件需要持久化配置/状态时，使用 `plugin_storage` 表（KV 模式），而非各自建表：

```typescript
import { pluginStore } from '@/lib/plugins/store'
await pluginStore.set('my-plugin', 'apiKey', 'xxx')
const key = await pluginStore.get('my-plugin', 'apiKey')
```

需要扩展**结构化数据**时才用 `extendSchema` 加字段。

---

## 8. 主题系统架构

### 8.1 模型：样式 + 布局主题

主题提供三样东西：**设计 token**（色/字/间距）、**布局模板**（Header/Footer/列表/详情骨架）、**可选组件覆盖**。换主题不改数据结构。

### 8.2 主题结构

```
themes/
  └─ inkstone/                   # 默认主题
     ├─ theme.config.ts          # 元信息：name/author/version/extends
     ├─ tokens.css               # @theme 变量（色/字/间距/圆角/动效）
     ├─ layouts/
     │   ├─ Header.tsx
     │   ├─ Footer.tsx
     │   ├─ PostLayout.tsx       # 日记详情布局
     │   ├─ PostListLayout.tsx
     │   ├─ GalleryLayout.tsx
     │   └─ ArchiveLayout.tsx
     └─ components/              # 可选：覆盖默认组件
        └─ PostCard.tsx
```

### 8.3 主题加载

```typescript
// src/lib/theme/index.ts
import { resolvedTheme } from '@/themes.config'  // 当前启用主题

export const theme = resolvedTheme
// 组件中：import { PostLayout } from '@/lib/theme'
// → 解析到 themes/<current>/layouts/PostLayout.tsx
```

```typescript
// themes.config.ts（根配置）
import inkstone from './themes/inkstone/theme.config'
export const currentTheme = 'inkstone'
export const resolvedTheme = inkstone
```

### 8.4 主题继承

主题可声明 `extends: 'parent-theme'`，仅覆盖部分 token/layout，其余继承父主题。便于做"子主题"。

```typescript
// themes/dark-ink/theme.config.ts
import inkstone from '../inkstone/theme.config'
export default {
  ...inkstone,
  name: 'dark-ink',
  extends: 'inkstone',
  tokens: './tokens.css',   // 只覆盖配色
}
```

> 完整 token 清单与布局契约见 [主题开发文档](../themes/THEME_DEV.md)。

---

## 9. 文件存储设计

### 9.1 本地存储 + Docker 持久卷

```
上传 → /api/upload
  → 校验（类型 jpg/png/webp/gif，≤5MB）
  → sharp 生成原图（≤1920px）+ 缩略图（400px）
  → 写入 /app/data/uploads/{yyyy}/{mm}/{name}.jpg
  → 返回 URL（经 /uploads/ 静态服务或 Nginx 直出）
```

Docker 中挂载持久卷到 `/app/data/uploads`，宿主机备份该目录即可。

### 9.2 缩略图

用 `sharp` 处理（Bun 兼容）。上传时同步生成，URL 形如 `/uploads/2026/06/xxx-thumb.jpg`。

---

## 10. SEO 与搜索引擎收录

### 10.1 技术手段

| 手段 | 实现 |
|------|------|
| **SSR 全量直出** | 公开页用 Server Component，爬虫拿到完整 HTML（非空壳） |
| **Metadata API** | 每页 `generateMetadata` 生成 title/description/OG/Twitter |
| **JSON-LD 结构化数据** | BlogPosting / Person / WebSite / BreadcrumbList / CollectionPage |
| **sitemap.xml** | 动态生成，含日记/相册/页面/分类，自动更新 |
| **robots.txt** | 允许全部公开路径，禁 `/admin`，声明 sitemap |
| **canonical** | 每篇日记 `<link rel="canonical">` 防重复内容 |
| **语义化 HTML** | `<article><nav><main><time>` 等 |
| **Open Graph** | 每篇含 og:image（自动生成或上传的封面） |
| **加载性能** | SSR + 图片懒加载 + 字体子集 → LCP 优化利于排名 |

### 10.2 JSON-LD 示例

```tsx
// 日记详情页注入
<script type="application/ld+json" dangerouslySetInnerHTML={{
  __html: JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    datePublished: post.publishedAt,
    dateModified: post.updatedAt,
    author: { '@type': 'Person', name: settings.authorName },
    image: post.coverImage,
    description: post.excerpt,
    mainEntityOfPage: { '@type': 'WebPage', '@id': canonicalUrl },
  })
}} />
```

### 10.3 收录提交流程（部署后手动）

1. 绑定域名 + HTTPS（Nginx + Let's Encrypt）
2. 生成并提交 `sitemap.xml` 到 [Google Search Console](https://search.google.com/search-console)
3. 提交到 [Bing Webmaster Tools](https://www.bing.com/webmasters)
4. （国内）提交到百度搜索资源平台
5. 用 [Rich Results Test](https://search.google.com/test/rich-results) 验证结构化数据
6. 后续观察索引状态

> 详细步骤见 [步骤文档](../guide/STEPS.md) 阶段九/十。

---

## 11. 缓存策略

自托管下缓存成本可控，但仍用缓存减负：

| 层 | 机制 | TTL | 失效 |
|----|------|-----|------|
| 页面 | Next.js `revalidate` 或全 SSR | 5-60 分钟 | `revalidatePath` |
| 数据查询 | `unstable_cache` + tag | 5 分钟 | `revalidateTag` |
| 静态资源 | Nginx 强缓存 | 1 年 | 文件名哈希 |
| 图片 | Nginx 缓存 | 1 年 | URL 含时间戳 |

内容变更时主动失效（发布日记 → revalidate 首页/列表/归档）。

---

## 12. 安全设计

| 威胁 | 防护 |
|------|------|
| **密码泄露** | bcrypt 哈希（cost 10+）；永不存明文/可逆 |
| **暴力破解登录** | 登录限流（IP + 用户名维度，5 次/分钟） |
| **会话劫持** | cookie HttpOnly + Secure + SameSite；token 随机 64 字符 |
| **CSRF** | Server Actions 内置 origin 校验；状态变更检查同源 |
| **XSS** | React 转义；MDX sanitize；富文本白名单 |
| **SQL 注入** | Drizzle 全参数化 |
| **文件上传** | 类型白名单 + magic number + 大小限制 + 重命名 |
| **引导页滥用** | `/setup` 强制校验无管理员才放行 |
| **插件沙箱** | 插件代码运行在主进程（编译时集成，信任模型）；仅装可信来源 |
| **垃圾提交** | IP 哈希 + 频率限制 + Honeypot + 待审核 |

---

## 13. 模块划分

| 模块 | 核心文件 | 扩展点 |
|------|---------|--------|
| Post | `lib/services/post-service.ts` | `onRenderPost` hook |
| Gallery | `lib/services/gallery-service.ts` | - |
| Category/Tag | `lib/db/queries/categories.ts` | - |
| Page | `lib/db/queries/pages.ts` | - |
| Friend | `lib/services/friend-service.ts` | - |
| Guestbook | `lib/services/guestbook-service.ts` | `onGuestbookSubmit` hook |
| Auth | `lib/auth.ts`, `middleware.ts` | - |
| Settings | `lib/db/queries/settings.ts` | - |
| **Plugin Engine** | `lib/plugins/` | 全部 hooks |
| **Theme Engine** | `lib/theme/`, `themes/` | token + layouts |
| **SEO** | `lib/seo/`, `app/sitemap.ts` | - |
| **Upload** | `lib/upload.ts` | - |

---

## 14. 部署架构（Docker Compose）

### 14.1 拓扑

```
              Internet
                 │
                 ▼
       ┌─────────────────┐
       │   Nginx (443)   │  ← Let's Encrypt HTTPS
       │   反向代理+静态  │
       └────────┬────────┘
                │ :3000
       ┌────────▼────────┐        ┌──────────────┐
       │   App (Bun)     │───────▶│ PostgreSQL   │
       │   Next.js SSR   │        │   :5432      │
       └────────┬────────┘        └──────────────┘
                │
       ┌────────▼────────┐
       │ /app/data/      │  持久卷
       │  uploads/       │
       └─────────────────┘
```

### 14.2 compose 服务

```yaml
services:
  app:        # 多阶段构建，最终基于 oven/bun，体积小
    build: .
    env_file: .env
    volumes: [uploads:/app/data/uploads]
    depends_on: [postgres]
  postgres:
    image: postgres:16-alpine
    volumes: [pgdata:/var/lib/postgresql/data]
  nginx:
    image: nginx:alpine
    ports: ["80:80", "443:443"]
    volumes: [./nginx.conf:/etc/nginx/conf.d/default.conf, certs:/etc/nginx/certs]
volumes: { uploads: {}, pgdata: {}, certs: {} }
```

### 14.3 Bun Dockerfile

```dockerfile
# 多阶段：构建用全镜像，运行用精简
FROM oven/bun:1 AS base
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile
COPY . .
RUN bun run build

FROM oven/bun:1-slim AS runner
WORKDIR /app
COPY --from=base /app/.next/standalone ./
COPY --from=base /app/.next/static ./.next/static
COPY --from=base /app/public ./public
EXPOSE 3000
CMD ["bun", "run", "server.js"]
```

### 14.4 环境变量（.env）

```bash
DATABASE_URL=postgresql://blog:password@postgres:5432/blog
SESSION_SECRET=                          # 随机 64 字符，签发/校验 session
APP_URL=https://your-blog.com
UPLOAD_DIR=/app/data/uploads
MAX_UPLOAD_SIZE_MB=5
SETUP_COMPLETED=                         # 首次引导完成后置 true（双保险）
```

### 14.5 备份

- **数据库**：`pg_dump` 定时任务 → 打包到宿主机/对象存储
- **图片**：备份 `/app/data/uploads` 卷
- **配置**：`.env`、`plugins.config.ts`、`themes.config.ts` 纳入 Git

---

*文档版本：v2.0 · 运行时 Bun · 自托管 Docker · 最后更新 2026-06-15*
