# 设计与架构文档 (Design & Architecture)

> 个人博客全栈应用 · 系统设计 v3
> 技术栈：Next.js 16 · React 19 · Drizzle ORM · PostgreSQL 16 · Tailwind CSS v4 · shadcn/ui · Bun · Docker Compose
>
> 本文档如实描述 `blog/` 的实际实现。v3 相对历史 v2 的主要修正：纠正版本号（Next 15→16）、密码哈希库（Bun.password→bcryptjs）、内容渲染（MDX→marked/shiki/sanitize-html）、中间件文件（middleware.ts→proxy.ts）；移除代码中未实现的插件系统与主题系统相关章节。

---

## 目录

1. [系统概览](#1-系统概览)
2. [功能需求](#2-功能需求)
3. [架构分层](#3-架构分层)
4. [数据模型设计](#4-数据模型设计)
5. [认证与授权](#5-认证与授权)
6. [引导初始化（Setup Wizard）](#6-引导初始化setup-wizard)
7. [内容渲染管线](#7-内容渲染管线)
8. [文件存储设计](#8-文件存储设计)
9. [SEO 与搜索引擎收录](#9-seo-与搜索引擎收录)
10. [缓存策略](#10-缓存策略)
11. [邮件通知](#11-邮件通知)
12. [安全设计](#12-安全设计)
13. [模块划分](#13-模块划分)
14. [部署架构（Docker Compose）](#14-部署架构docker-compose)

---

## 1. 系统概览

### 1.1 产品定位

个人博客：博主单方面发布内容（文章 / 瞬间 / 相册 / 自定义页面），访客匿名浏览与互动（评论 / 留言 / 友邻申请）。核心价值是**记录与表达**，并通过 SSR + ISR 保障 SEO 收录与首屏性能。

### 1.2 用户角色

| 角色 | 访问范围 | 认证方式 |
|------|---------|---------|
| **访客**（匿名） | 公开页面；可提交留言/友邻申请/评论 | 无需登录 |
| **管理员**（博主） | 全部公开页面 + 后台管理 | 用户名 + 密码（首次经引导页创建） |

### 1.3 设计原则

- **Server-First**：默认 Server Component，交互处降级 Client Component
- **类型安全贯穿**：DB schema → Server Action/Function → 组件，全链路 TypeScript
- **ISR + 按需失效**：公开内容页 SSR + revalidate，写操作 `revalidatePath` + Redis `invalidate` 双保险
- **SEO 内建**：SSR + 结构化数据 + sitemap 从架构层保障收录

---

## 2. 功能需求

### 2.1 核心功能矩阵

| 模块 | 访客可见 | 访客可提交 | 管理员管理 | 存储 |
|------|:-------:|:---------:|:---------:|:-------:|
| **首页** | ✅ | - | - | 动态聚合 |
| **文章** | ✅ | - | ✅ CRUD | DB |
| **瞬间** | ✅ | - | ✅ CRUD | DB |
| **相册** | ✅ | - | ✅ CRUD+上传 | DB + 文件 |
| **归档** | ✅ | - | 自动 | 派生 |
| **自定义页面** | ✅ | - | ✅ CRUD | DB |
| **关于我** | ✅ | - | ✅ 编辑 | DB（页面表） |
| **导航** | ✅ | - | ✅ CRUD | DB（独立 nav_item 表） |
| **友邻** | ✅ | ✅ 申请 | ✅ 审核 | DB |
| **留言本** | ✅ | ✅ 留言 | ✅ 审核 | DB |
| **评论** | ✅ | ✅ 评论 | ✅ 审核 | DB（嵌套） |

### 2.2 非功能需求

| 维度 | 目标 |
|------|------|
| 性能 | SSR 首屏直出；公开页 ISR 缓存 |
| SEO | Google/Bing 可收录；文章页含 BlogPosting 结构化数据 |
| 可访问性 | 语义化 HTML；焦点可见；reduced-motion 支持 |
| 可移植 | Docker Compose 一键部署，数据可备份迁移 |

---

## 3. 架构分层

### 3.1 整体架构图

```
┌─────────────────────────────────────────────────────────┐
│                      浏览器 / 爬虫                         │
│  ┌──────────┐  ┌──────────┐  ┌───────────────────────┐ │
│  │ Client   │  │ Server   │  │ Server Components     │ │
│  │ Component│  │ Actions  │◀─│ (SSR 渲染，含 SEO)    │ │
│  │ (交互层)  │  │ (写操作) │  │                       │ │
│  └────┬─────┘  └────┬─────┘  └───────────┬───────────┘ │
└───────┼─────────────┼────────────────────┼─────────────┘
        │             │ (RSC 协议/HTTP)      │
        ▼             ▼                     ▼
┌─────────────────────────────────────────────────────────┐
│              Next.js 16 (App Router) · Bun 运行时         │
│                                                          │
│  ┌─────────────────────────────────────────────────┐    │
│  │  Route Handlers (app/api/)                      │    │
│  │  · /api/auth/login · /api/auth/logout           │    │
│  │  · /api/setup · /api/upload · /api/view         │    │
│  │  (后台写操作走 Server Actions，非 API 路由)       │    │
│  └──────────────────────┬──────────────────────────┘    │
│                          │                               │
│  ┌───────────────────────▼─────────────────────────┐    │
│  │  proxy.ts (Next 16 中间件)                       │    │
│  │  · 保护 /admin/* 与 /api/admin/*                │    │
│  └──────────────────────┬──────────────────────────┘    │
│                          │                               │
│  ┌──────────▼─────────┐  ┌──────────▼──────────┐        │
│  │  Data Layer        │  │  Auth               │        │
│  │  (Drizzle + PG)    │  │  · 用户名/密码       │        │
│  │  · queries/ (读)   │  │  · bcryptjs 哈希     │        │
│  │  · actions/ (写)   │  │  · DB session cookie │        │
│  └──────────┬─────────┘  └─────────────────────┘        │
│             │                                            │
│  ┌──────────▼──────────┐  ┌──────────────────────┐      │
│  │  Cache (Redis 可选) │  │  Storage: uploads    │      │
│  │  · cache-aside      │  │  /app/data/uploads   │      │
│  │  · 降级直连 DB      │  │  (持久卷)            │      │
│  └─────────────────────┘  └──────────────────────┘      │
└─────────────────────────────────────────────────────────┘
        │
        ▼
┌───────────────────┐  ┌──────────────┐
│  PostgreSQL 16    │  │  Redis 7     │  (Docker 容器，同 compose)
└───────────────────┘  └──────────────┘
```

### 3.2 分层职责

| 层 | 位置 | 职责 | 规则 |
|----|------|------|------|
| **表现层** | `app/*/page.tsx`, `components/` | 渲染、交互 | 不直连 DB（调 queries/actions） |
| **接口层** | `app/api/*/route.ts`, `lib/actions/` | HTTP 端点 / Server Actions | 鉴权 + 校验 + 编排 |
| **数据层** | `lib/db/queries/`（读）, `lib/db/schema.ts` | CRUD | 纯数据访问 |
| **基础设施** | `lib/auth.ts`, `lib/cache.ts`, `lib/redis.ts`, `lib/upload.ts`, `lib/notifications.ts` | 横切能力 | 可独立测试 |

> 注：项目未设独立的 `lib/services/` 服务层。业务编排直接在 Server Actions 内完成（鉴权 → zod 校验 → DB 写 → revalidatePath/invalidate → setFlash → redirect）。

### 3.3 渲染策略（SEO 友好）

| 页面 | 渲染 | 理由 |
|------|------|------|
| 公开内容页（文章/相册/归档/页面） | **SSR + ISR**（`revalidate`） | 自托管无缓存成本，SSR 利于爬虫即时拿到完整 HTML |
| 文章详情 | SSG `generateStaticParams` + ISR | 已发布内容预渲染，兼顾性能与收录 |
| 留言本、友邻、瞬间 | SSR（动态） | 实时提交，需最新 |
| 后台 | SSR + 认证守卫 | 个人化 |

---

## 4. 数据模型设计

### 4.1 ER 概览

```
┌─────────┐    ┌──────────┐    ┌──────────────┐    ┌─────────────┐
│ users   │    │ sessions │    │  posts       │    │ categories  │
│(管理员) │    │ (会话)   │    │  (文章)      │    │ (分类)      │
└─────────┘    └──────────┘    └──────┬───────┘    └──────┬──────┘
                                      │ N:M               │ N:M
                                ┌─────┴──────┐     ┌───────┴──────┐
                                │ post_tags  │     │post_category │
                                └────────────┘     └──────────────┘
   ┌──────────┐  ┌────────┐  ┌──────────┐  ┌──────────────┐  ┌──────────┐
   │ albums   │─1│photos  │  │ pages    │  │friends       │  │friend_   │
   │(相册)    │N│(照片)  │  │(自定义页)│  │(友邻)        │  │requests  │
   └──────────┘  └────────┘  └──────────┘  └──────────────┘  └──────────┘
   ┌──────────────────┐  ┌──────────────┐  ┌──────────┐  ┌────────────┐
   │guestbook_        │  │site_settings │  │ moments  │  │ nav_items  │
   │messages(留言)    │  │(单行配置)    │  │(瞬间)    │  │(导航项)    │
   └──────────────────┘  └──────────────┘  └──────────┘  └────────────┘
                          ┌──────────────┐
                          │password_reset│  (表已建，路由未实现)
                          └──────────────┘
```

### 4.2 Schema 要点

完整定义见 `src/lib/db/schema.ts`（约 300 行）。核心表：

- **认证**：`user`（id/username/email/passwordHash/role）、`session`（token + expiresAt）、`password_reset`（token，表已建但暂无对应路由）
- **内容**：`post`（含 SEO 字段 seoTitle/seoDescription/canonicalUrl + viewCount + isPinned）、`album` + `photo`、`page`、`moment`（含 images jsonb）
- **分类**：`category`、`tag`，通过 `post_category`、`post_tag` 多对多关联
- **互动**：`comment`（嵌套，parentId 自引用 + isAdmin 标记）、`guestbook_message`、`friend`、`friend_request`
- **系统**：`nav_item`（独立表，type=page 关联 pages / type=custom 自定义链接，与页面解耦）、`site_setting`（单行表，id=1）

**枚举**：`post_status`（draft/published/archived）、`moderation_status`（pending/approved/rejected）。

> 索引：posts 按 status/publishedAt/slug 建；评论按 postId/parentId/status；session 按 token 唯一索引。

---

## 5. 认证与授权

### 5.1 认证机制：用户名 + 密码

```
登录流程：
  POST /api/auth/login { username, password, website? }   (website 为 honeypot)
    → 按 username 查 user 表
    → bcrypt.compare(明文, user.passwordHash)
    → 通过：createSession（DB 存 token + 写 HttpOnly cookie）
    → 失败：统一返回「用户名或密码错误」（不区分，防枚举）
```

- **密码哈希**：`bcryptjs`，cost = 10（`hashPassword` / `verifyPassword` in `src/lib/auth.ts`）。选用 bcryptjs 而非 `Bun.password`，以兼容不同运行时（Node/Bun）。
- **Session**：DB 存储（`sessions` 表），token 为 `crypto.randomBytes(32).toString('hex')`（64 字符），cookie `httpOnly + secure(prod) + sameSite=lax`，有效期 7 天。
- **校验**：`getCurrentUser()` 查 sessions join users，`gt(sessions.expiresAt, now)` 过滤过期会话。

### 5.2 权限守卫

```typescript
// src/lib/auth.ts
export async function requireAdmin(): Promise<CurrentUser> {
  const user = await getCurrentUser()
  if (!user || user.role !== 'admin') {
    redirect('/login')
  }
  return user
}
```

所有后台 Server Action 首行调用 `await requireAdmin()`。

### 5.3 边界路由保护（proxy.ts）

Next.js 16 用 `proxy.ts` 替代 `middleware.ts`（见 `src/proxy.ts`）。仅做轻量边界保护：

```typescript
// src/proxy.ts —— 仅保护 /admin/* 与 /api/admin/*（注：api/admin/ 当前为空，写操作走 Server Actions）
export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl
  if (pathname.startsWith('/admin') || pathname.startsWith('/api/admin')) {
    const token = req.cookies.get('session')?.value
    if (!token) return NextResponse.redirect(/* → /login?redirect=... */)
  }
  return NextResponse.next()
}
```

> 注意：proxy.ts **只检查 cookie 是否存在**，不查 DB 校验有效性（避免每个请求查库）。真正的鉴权在各 Server Action / Route Handler 内用 `requireAdmin()` / `getCurrentUser()` 完成。这是一种"双层防御"：proxy 挡无 cookie 的请求，业务层校验真实身份。

---

## 6. 引导初始化（Setup Wizard）

### 6.1 流程

```
数据库迁移后 user 表为空
       │
       ▼
POST /api/setup（仅在 isSetupRequired() 为真时可访问）
       │
       ▼
校验 zod（siteName/username/email/password/confirmPassword + honeypot）
       │
       ▼
bcryptjs 哈希密码 → 创建 admin user + 写 site_settings(id=1) → createSession 自动登录
       │
       ▼
revalidatePath('/', 'layout') → 跳转 /admin
```

### 6.2 实现要点

- **`isSetupRequired()`**（`src/lib/setup.ts`）：环境变量双保险（`SETUP_COMPLETED=true` 直接返回 false）+ 内存缓存（5 分钟 TTL）+ 查 user 表 count。
- **防重放**：`/api/setup` 内再次校验 user 表为空，否则 403 `SETUP_ALREADY_DONE`。
- **首次访问体验**：未完成初始化时，根页面布局会引导用户到 `/setup`。

---

## 7. 内容渲染管线

后台使用 wangEditor 富文本编辑器输出 HTML；为兼容历史 Markdown 存量，渲染层做格式自动判定（`src/lib/render.ts`）：

```
内容存储 (text)
    │
    ├─ looksLikeHtml()  ──是──→ 原样 HTML
    │                              │
    └─ 否 → marked() 解析 ─────────┤
                                   ▼
                    sanitize-html(SANITIZE_OPTIONS)  ← 消毒，防 XSS
                                   │
                                   ▼
                    unified 管道: rehype-parse → rehype-shiki → rehype-stringify
                    (Shiki 单主题 dracula 高亮 <pre><code>)
                                   │
                                   ▼
                            安全 HTML
```

**安全设计**（`SANITIZE_OPTIONS`）：
- 白名单标签（p/h/strong/a/img/table/video 等）+ 白名单属性
- `allowedStyles` 用正则限制 color/font-size/font-family 等，防 CSS 注入（`url()`/`expression()`）
- `a` 标签强制 `target=_blank rel=noopener noreferrer`
- `allowedSchemes` 仅 http/https/mailto

评论、留言正文同样经此管线消毒。

---

## 8. 文件存储设计

```
POST /api/upload（需 admin）
  → 校验：类型白名单(jpg/png/webp/gif) + 大小(≤ MAX_UPLOAD_SIZE_MB, 默认5)
  → sharp 解码（隐式 magic number 校验：非图片会抛错）
  → 生成原图（resize ≤1920px, jpeg q85）+ 缩略图（400px, q75）
  → 写 {UPLOAD_DIR}/{yyyy}/{mm}/{timestamp}-{rand8}.jpg + -thumb.jpg
  → 返回 { url, thumbUrl, width, height }
```

- **UPLOAD_DIR**：开发默认 `./public/uploads`（可直接静态访问），生产 `/app/data/uploads`（Docker 持久卷）。
- **路径处理**（`src/lib/upload.ts`）：`path.isAbsolute()` 判断——生产用绝对路径时不能再 `path.join` 到 cwd 下（会变成 `/app/app/data/uploads`，写到卷外 nginx 找不到）。
- **nginx 直出**：生产 `/uploads/` 由 nginx `alias` 到上传卷，`expires 1y immutable`，不经 Node 处理。

---

## 9. SEO 与搜索引擎收录

### 9.1 技术手段

| 手段 | 实现 |
|------|------|
| **SSR 全量直出** | 公开页用 Server Component，爬虫拿到完整 HTML |
| **Metadata API** | `generateMetadata` 生成 title/description/OG/Twitter（layout 根 + 文章/相册/自定义页） |
| **JSON-LD** | 文章详情页注入 `BlogPosting`（headline/datePublished/dateModified/image/mainEntityOfPage） |
| **sitemap.xml** | `app/sitemap.ts`，`force-dynamic`，含 8 静态路由 + 文章/相册/页面动态路由，base=APP_URL |
| **robots.txt** | `app/robots.ts`，allow /，disallow /admin /api /login /setup，声明 sitemap |
| **canonical** | 文章页 `<link rel="canonical">` 防重复内容 |
| **ISR** | `revalidate` 配置（首页 3600s、相册/友邻 3600s、留言 60s、瞬间 600s） |
| **generateStaticParams** | 文章详情预生成已发布文章（≤1000），兼顾 SSG 性能与收录 |

### 9.2 收录提交流程（部署后手动）

1. 绑定域名 + HTTPS（nginx + Let's Encrypt）
2. 访问 `https://域名/sitemap.xml` 确认可访问
3. 提交到 [Google Search Console](https://search.google.com/search-console)
4. 提交到 [Bing Webmaster Tools](https://www.bing.com/webmasters)
5. （国内）提交到百度搜索资源平台
6. 用 [Rich Results Test](https://search.google.com/test/rich-results) 验证文章结构化数据

> ⚠️ 上线前必须将 `APP_URL` 改为真实域名，否则 sitemap/canonical/OG/邮件链接全是 localhost。

---

## 10. 缓存策略

自托管下用缓存减负，但**全链路可降级**（Redis 未配置时直接查 DB，业务不中断）。

### 10.1 应用层缓存（`src/lib/cache.ts`）

cache-aside + 按标签批量失效：

- `cache<T>(key, tags, producer, ttl?)`：读先查 Redis，未命中走 producer 回填。TTL 默认读 `REDIS_CACHE_TTL`（300s）。
- `invalidate(...tags)`：按标签删键。每个 key 写入时通过 `sadd` 加入到对应标签集合，失效时 `smembers` + `del`。
- **Date 安全序列化**：`withDateMarkers` 递归把 Date 转成 `{$date: iso}` 再 stringify（因 `JSON.stringify` replacer 在 `toJSON` 之后执行，无法识别 Date），`dateReviver` 还原。
- **降级**：`redis` 为 null 或任何 Redis 操作抛错，均回退直连 DB。

### 10.2 缓存层总览

| 层 | 机制 | TTL | 失效 |
|----|------|-----|------|
| 页面 | Next.js `revalidate` | 60–3600s（按页） | `revalidatePath` |
| 数据查询 | Redis cache-aside（tag） | 300s | `invalidate(...tags)` |
| 静态资源 | nginx 强缓存 | 1 年 | 文件名/路径 |
| 图片 | nginx | 1 年 immutable | URL 含时间戳 |

内容变更时，Server Action 同时调用 `revalidatePath`（Next 层）+ `invalidate(...)`（Redis 层），双保险。

### 10.3 引导检测缓存

`isSetupRequired()` 有独立内存缓存（5 分钟 TTL），避免每个请求查 user 表。

---

## 11. 邮件通知

内置邮件通知（`src/lib/notifications.ts`，nodemailer），配置走 `SMTP_*` 环境变量。**未配置 `SMTP_HOST` 时所有通知静默跳过**（no-op），不影响业务。

触发场景（均 fire-and-forget，调用方 `.catch(()=>{})`）：

| 场景 | 函数 | 收件人 |
|------|------|--------|
| 新评论 | `notifyNewComment` | 博主（博主自己的评论跳过） |
| 评论审核通过 | `notifyCommentApproved` | 父评论作者（有邮箱时） |
| 新留言 | `notifyNewGuestbook` | 博主 |
| 新友邻申请 | `notifyNewFriendRequest` | 博主 |

通知目标邮箱优先级：`SMTP_NOTIFY_TO` > 站点设置 `socialLinks.email`。

---

## 12. 安全设计

| 威胁 | 防护 |
|------|------|
| **密码泄露** | bcryptjs 哈希（cost 10）；永不存明文 |
| **会话劫持** | cookie httpOnly + secure(prod) + sameSite=lax；token 随机 64 字符 |
| **CSRF** | Server Actions 内置 origin 校验 |
| **XSS** | React 转义；富文本经 sanitize-html 白名单消毒；CSS 注入防护（正则限制 style） |
| **SQL 注入** | Drizzle 全参数化 |
| **文件上传** | 类型白名单 + sharp 真实解码（magic number）+ 大小限制 + 随机重命名 |
| **引导页滥用** | `/api/setup` 强制校验 user 表为空 + SETUP_COMPLETED 双保险 |
| **垃圾提交** | Honeypot 字段（website）+ 所有用户提交默认 pending 待审核 |
| **登录枚举** | 登录失败统一返回「用户名或密码错误」，不区分用户名是否存在 |

> 注：当前**未实现**登录/提交限流（无 rate limiting）。如需更强防护，建议在 nginx 层加 `limit_req` 或引入应用层限流。

---

## 13. 模块划分

| 模块 | 核心文件 |
|------|---------|
| 文章 | `lib/actions/posts.ts`, `lib/db/queries/posts.ts`, `app/(public)/articles/`, `app/admin/posts/` |
| 瞬间 | `lib/actions/moments.ts`, `lib/db/queries/moments.ts`, `app/(public)/moments/`, `app/admin/moments/` |
| 相册 | `lib/actions/gallery.ts`, `lib/db/queries/albums.ts`, `app/(public)/gallery/`, `app/admin/gallery/` |
| 页面 | `lib/actions/pages.ts`, `lib/db/queries/pages.ts`, `app/(public)/[slug]/`, `app/admin/pages/` |
| 导航 | `lib/actions/navItems.ts`, `lib/navigation.ts`, `lib/db/queries/navItems.ts` |
| 分类/标签 | `lib/actions/taxonomy.ts`, `lib/db/queries/categories.ts`, `lib/db/queries/tags.ts` |
| 评论 | `lib/actions/interactions.ts`, `lib/actions/moderation.ts`, `lib/db/queries/comments.ts` |
| 留言 | `lib/actions/interactions.ts`, `lib/actions/moderation.ts`, `lib/db/queries/guestbook.ts` |
| 友邻 | `lib/actions/interactions.ts`, `lib/actions/moderation.ts`, `lib/db/queries/friends.ts` |
| 设置 | `lib/actions/settings.ts`, `lib/db/queries/settings.ts` |
| 认证 | `lib/auth.ts`, `lib/validators/auth.ts`, `app/api/auth/`, `proxy.ts` |
| 引导 | `lib/setup.ts`, `app/setup/`, `app/api/setup/` |
| 上传 | `lib/upload.ts`, `app/api/upload/`, `components/admin/image-upload.tsx` |
| 渲染 | `lib/render.ts`（marked + shiki + sanitize-html） |
| 缓存 | `lib/cache.ts`, `lib/redis.ts` |
| 通知 | `lib/notifications.ts` |
| SEO | `app/sitemap.ts`, `app/robots.ts`, 各页 `generateMetadata` |

---

## 14. 部署架构（Docker Compose）

### 14.1 拓扑

```
              Internet
                 │
                 ▼
       ┌─────────────────┐
       │   nginx (443)   │  ← Let's Encrypt HTTPS，/uploads/ 直出
       │   反向代理+静态  │
       └────────┬────────┘
                │ :3000
       ┌────────▼────────┐        ┌──────────────┐
       │   app (Bun)     │───────▶│ PostgreSQL   │ :5432
       │   Next.js SSR   │        └──────────────┘
       └────────┬────────┘
                │            ┌──────────────┐
                └───────────▶│   Redis 7    │ :6379 (可选缓存)
                             └──────────────┘
       ┌─────────────────────┐
       │ /app/data/uploads   │  持久卷（nginx alias 直出）
       └─────────────────────┘
```

### 14.2 compose 服务（5 个）

| 服务 | 镜像 | 作用 |
|------|------|------|
| `app` | 自构建（oven/bun:1） | Next.js standalone 产物，挂 uploads 卷 |
| `postgres` | postgres:16-alpine | 数据库，healthcheck pg_isready |
| `redis` | redis:7-alpine | 缓存，RDB 持久化，healthcheck ping |
| `nginx` | nginx:alpine | 80+443 反代 + 静态，挂 nginx.conf/certs/uploads |
| `certbot` | certbot/certbot | 仅签发/续期时触发（profile=cert） |

卷：`uploads`, `pgdata`, `redisdata`, `certs`, `certbot-www`。

### 14.3 Dockerfile 要点（多阶段）

- **base**（oven/bun:1）：`bun install --frozen-lockfile` → COPY → **构建期 `ARG DATABASE_URL` 注入**（让 ISR 预渲染能连库）→ `bun run build`
- **runner**（oven/bun:1-slim）：复制 `.next/standalone` + `static` + `public`
  - ⚠️ **手动带入 `sharp`/`@img`**（standalone 不追踪原生二进制）和 **`shiki`/`@shikijs`**（语法数据文件），否则上传/高亮会运行时报错
  - `VOLUME ["/app/data/uploads"]`, `EXPOSE 3000`, `CMD ["bun","run","server.js"]`

> 必须在 `next.config.ts` 开启 `output: 'standalone'`。

### 14.4 nginx 配置要点

- 主域（如 `www.moecx.com`）+ 根域 301 → www，全程 HTTPS
- `client_max_body_size 6m`（5MB 上传 + 余量）
- `/uploads/` → `alias` 到上传卷，`expires 1y immutable`
- `/` → `proxy_pass http://app:3000`，带 `X-Real-IP`/`X-Forwarded-For`/`X-Forwarded-Proto` + WebSocket Upgrade 头
- `nginx.bootstrap.conf`：首次签发证书前临时用（仅 :80，无 ssl 指令，证书不存在时也能启动）

### 14.5 环境变量（生产 .env）

```bash
DATABASE_URL=postgresql://blog:强密码@postgres:5432/blog
DB_PASSWORD=强密码              # compose 注入给 postgres
APP_URL=https://你的域名        # ⚠️ 必填，影响 sitemap/canonical/OG/邮件
REDIS_URL=redis://redis:6379/0
UPLOAD_DIR=/app/data/uploads
MAX_UPLOAD_SIZE_MB=5
SETUP_COMPLETED=                # 引导完成后可置 true（双保险）
# SMTP（可选，不配则不发通知）
SMTP_HOST=...  SMTP_PORT=465  SMTP_SECURE=true
SMTP_USER=...  SMTP_PASSWORD=...  SMTP_FROM=...  SMTP_NOTIFY_TO=...
```

### 14.6 备份

- **数据库**：`pg_dump` 定时打包到宿主机/对象存储
- **图片**：备份 `/app/data/uploads` 卷
- **配置**：`.env` 纳入服务器管理（不入 Git）

---

*文档版本：v3.0 · 如实反映代码 · 最后更新 2026-06-18*
