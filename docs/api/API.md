# API 文档 (API Reference)

> 个人博客全栈应用 · 接口规范 v3
> Next.js 16 Route Handlers · Server Actions · Drizzle ORM · Bun
>
> v3 变更：如实反映代码现状。删除不存在的插件 Hook、revalidate、找回密码、修改密码/资料等接口；统一接口命名与真实导出一致；移除限流描述（代码无实现）。

---

## 目录

1. [通用约定](#1-通用约定)
2. [引导初始化 Setup](#2-引导初始化-setup)
3. [认证 Auth](#3-认证-auth)
4. [文章 Posts](#4-文章-posts)
5. [瞬间 Moments](#5-瞬间-moments)
6. [相册 Albums](#6-相册-albums)
7. [分类与标签](#7-分类与标签)
8. [自定义页面 Pages](#8-自定义页面-pages)
9. [导航 NavItems](#9-导航-navitems)
10. [友邻 Friends](#10-友邻-friends)
11. [留言本 Guestbook](#11-留言本-guestbook)
12. [评论 Comments](#12-评论-comments)
13. [站点设置 Settings](#13-站点设置-settings)
14. [文件上传 Upload](#14-文件上传-upload)
15. [SEO 资源](#15-seo-资源)
16. [错误码参考](#16-错误码参考)

---

## 1. 通用约定

### 接口形态

本项目的写操作几乎全部通过 **Server Actions** 实现，HTTP **Route Handler** 仅用于少数无法走表单/Action 的场景（上传、浏览量统计、引导、登录登出）。后台数据变更没有 `/api/admin/*` 子路由——`src/app/api/admin/` 目录存在但为空。

| 类型 | 场景 | 调用方式 |
|------|------|---------|
| **Server Action** | 所有受保护的数据变更、前台表单提交 | `<form action={fn}>` |
| **Route Handler** | 文件上传、浏览量统计、登录/登出/引导 | HTTP `POST /api/*` |
| **Server Function** | 数据读取（前台/后台） | RSC 内 `await fn()` |
| **Next 约定文件** | sitemap.xml、robots.txt | `sitemap.ts` / `robots.ts` |

### 响应信封

Route Handler 与部分 Server Action 使用统一信封：

```typescript
{ success: true,  data: T }
{ success: false, error: { code, message, fieldErrors? } }
```

说明：
- 内容写入类 Server Action（create/update/delete 系列）在校验失败时返回 `{ error: fieldErrors }`，成功时通过 `redirect()` 跳转，不返回信封。
- 前台表单 Action（留言/友邻/评论）返回 `{ success: boolean, message?, error? }`。
- `/api/view` 不使用信封，返回 `{ ok: true }` 或 `{ error: '...' }`。

### 鉴权标记

| 标记 | 含义 |
|------|------|
| 🔓 公开 | 无需认证 |
| 🛠️ 仅未初始化 | 仅当数据库无管理员（`isSetupRequired()` 为真）时可访问 |
| 👤 管理员 | 需 admin session（`requireAdmin()` / `getCurrentUser().role === 'admin'`） |

### 反垃圾说明

本项目**未实现限流**。前台公开提交接口（留言、友邻申请、评论）均依赖：
1. **Honeypot**：表单含隐藏的 `website` 字段，非空视为机器人，静默成功但不写入。
2. **待审核**：访客提交统一写入 `status='pending'`，需博主后台审核后才公开。

### 缓存失效

Server Action 内通过 `revalidatePath()` 与自建标签缓存 `invalidate(tag, ...)` 双轨失效。各 Action 的实际 revalidate 目标见对应小节。

---

## 2. 引导初始化 Setup

### 2.1 检测是否需要初始化

`Server Function: isSetupRequired()` 🔓

```typescript
// src/lib/setup.ts
// 返回 true 表示需要初始化（数据库 users 表无管理员）
export async function isSetupRequired(): Promise<boolean>

// 失效引导检测缓存（初始化完成后调用）
export function invalidateSetupCache(): void
```

### 2.2 完成初始化

`POST /api/setup` 🛠️

| | |
|---|---|
| 鉴权 | 🛠️ 仅未初始化（`isSetupRequired()` 为真；否则返回 403 `SETUP_ALREADY_DONE`） |
| 反垃圾 | Honeypot `website`（非空时静默返回 `{status:'pending'}`，不写入） |

**请求**：
```json
{
  "siteName": "我的博客",
  "siteDescription": "...",
  "username": "admin",
  "email": "admin@example.com",
  "password": "至少8位",
  "website": ""
}
```

**处理**：
1. 校验 `setupSchema`；username 重复返回 409 `CONFLICT`。
2. `hashPassword(password)` 哈希密码。
3. 创建首个 `role='admin'` 用户。
4. 写 `siteSettings`（单行表，`id=1`，`onConflictDoUpdate`）。
5. `createSession(user.id)` 自动登录。
6. `invalidateSetupCache()` + `revalidatePath('/', 'layout')` 全站失效。

**响应**：
```json
{ "success": true, "data": { "userId": "uuid", "redirectTo": "/admin" } }
```

---

## 3. 认证 Auth

> 认证采用用户名/密码 + DB session（`sessions` 表）+ HttpOnly cookie。**无 OAuth、无 Passkey、无找回/重置密码接口**（`password_resets` 表存在但无对应路由）。

### 3.1 登录

`POST /api/auth/login` 🔓

| | |
|---|---|
| 鉴权 | 🔓 公开 |
| 反垃圾 | Honeypot `website`（非空时静默返回 `redirectTo:'/admin'`，不创建 session） |

**请求**：
```json
{ "username": "admin", "password": "明文密码", "website": "" }
```

**处理**：
1. `loginSchema` 校验。
2. 按 username 查 `users`；用户不存在或密码校验失败，统一返回「用户名或密码错误」（防枚举）。
3. 成功：`createSession(user.id)`，写 cookie。

**成功**：
```json
{ "success": true, "data": { "redirectTo": "/admin" } }
```

**失败**（统一信息）：
```json
{ "success": false, "error": { "code": "INVALID_CREDENTIALS", "message": "用户名或密码错误" } }
```

### 3.2 登出

`POST /api/auth/logout`

| | |
|---|---|
| 鉴权 | 读 cookie（无 token 时仍可调用，幂等） |

删除该 token 对应的 `sessions` 记录并清除 cookie。

**响应**：
```json
{ "success": true, "data": { "redirectTo": "/" } }
```

### 3.3 会话相关 Server Function（auth.ts）

| 函数 | 说明 |
|------|------|
| `getCurrentUser(): Promise<CurrentUser \| null>` | 从 cookie 解析 session，返回当前用户；未登录返回 null |
| `requireAdmin(): Promise<CurrentUser>` | 校验管理员，否则抛出（Server Action 内统一拒绝） |
| `createSession(userId)` / `hashPassword(plain)` / `verifyPassword(plain, hash)` | 会话/密码工具 |

> 代码中**不存在** `changePassword` / `updateProfile` 等 Server Action。

---

## 4. 文章 Posts

数据模型为 `posts`，前台 URL 为 `/articles`（不是 `/diary`）。正文为 Markdown/富文本，经 `marked` + Shiki + `sanitize-html` 渲染（**不是 MDX**）。

### 4.1 公开读取（Server Function）

| 函数 | 返回 |
|------|------|
| `getPublishedPosts(page=1, pageSize=10)` 🔓 | `{ items: Post[], pagination }`，按 `isPinned`、`publishedAt` 倒序 |
| `getPostBySlug(slug)` 🔓 | `{ ...post, categories[], tags[], prev, next }` 或 null |
| `getArchive()` 🔓 | 按年月分组的归档 |
| `calcReadingTime(content)` | 同步，返回阅读分钟数 |

> 注意：函数名是 `getPublishedPosts`（非 `getPosts`）；列表项为原始 post 字段，**不含** categories/tags，仅详情页带。

### 4.2 浏览量统计

`POST /api/view` 🔓

```json
{ "postId": "uuid" }
```

调用 `incrementViewCount(postId)`。由客户端触发，避免 SSR/ISR 缓存虚增阅读量。响应非信封格式：`{ ok: true }` / 400 `{ error:'invalid' }`。

### 4.3 管理（Server Actions，均 `requireAdmin()`）

| Action | 说明 | revalidate 目标 |
|--------|------|----------------|
| `createPost(formData)` 👤 | 校验 → 写入（slug 冲突 `onConflictDoNothing`，失败回 `{error:{slug}}`）→ `redirect('/admin/posts')` | `/`、`/articles`、`/archive` + 标签 `posts`/`archive` |
| `updatePost(id, formData)` 👤 | 草稿→发布时置 `publishedAt`；slug 变更同时失效旧路径 | 同上 + `/articles/{slug}` |
| `deletePost(id)` 👤 | 删除并级联 | 同上 |

`postSchema` 字段：`title`(1-200)、`slug`(`/^[a-z0-9-]+$/`)、`content`(必填)、`excerpt`(≤300，空则由 `excerptFromRichContent` 生成)、`coverImage`、`status`('draft'|'published')、`isPinned`('on')、`seoTitle`(≤200)、`seoDescription`(≤300)。

后台列表读取：`getAdminPosts()` 👤、`getPostById(id)` 👤。

---

## 5. 瞬间 Moments

短动态，URL 为 `/moments`。

### 5.1 公开读取

| 函数 | 返回 |
|------|------|
| `getMoments(page=1, pageSize=20)` 🔓 | 分页瞬间列表 |
| `getMomentById(id)` 🔓 | 单条（后台用） |

### 5.2 管理（Server Actions，均 `requireAdmin()`）

| Action | 说明 |
|--------|------|
| `createMoment(formData)` 👤 | `content`(1-1000)、`mood`(≤50)、`status`；`images[]` 多文件（最多 9 张，经 `processUpload`）；revalidate `/moments`、`/` |
| `deleteMoment(id)` 👤 | 删除 + revalidate |

---

## 6. 相册 Albums

### 6.1 公开读取

| 函数 | 返回 |
|------|------|
| `getAlbums(page=1, pageSize=12)` 🔓 | 分页相册列表（仅 published） |
| `getAlbumById(id)` 🔓 | 相册 + 照片 |

### 6.2 管理（Server Actions，均 `requireAdmin()`）

| Action | 说明 |
|--------|------|
| `createAlbum(formData)` 👤 | `title`(1-200)、`description`(≤500)、`status`；发布时置 `publishedAt` |
| `updateAlbum(id, formData)` 👤 | 同上 |
| `deleteAlbum(id)` 👤 | 级联删除照片记录 |
| `deletePhoto(photoId, albumId)` 👤 | 删除单张照片（注意签名含 albumId 用于 revalidate） |

> 代码中**不存在** `addPhotos` / `updatePhoto` / `setAlbumCover`。（照片上传在创建相册后的管理页通过上传接口另行处理。）

后台列表：`getAdminAlbums()` 👤。

---

## 7. 分类与标签

### 7.1 公开读取

| 函数 | 返回 |
|------|------|
| `getCategories()` 🔓 | 分类列表 |
| `getCategoryBySlug(slug)` 🔓 | 单个分类 |
| `getTags()` 🔓 | 标签列表 |

> 代码中**不存在** `getPostsByCategory` 独立函数。

### 7.2 管理（Server Actions，均 `requireAdmin()`）

```typescript
createCategory(formData) 👤   // name(1-50)、slug?(可空,空则 makeSlug(name))、description?(≤200); slug 冲突 onConflictDoNothing
deleteCategory(id) 👤
createTag(formData) 👤        // name(1-50)、slug?(可空)
deleteTag(id) 👤
```

> 代码中**不存在** `updateCategory` / `updateTag`。

---

## 8. 自定义页面 Pages

### 8.1 公开读取

| 函数 | 返回 |
|------|------|
| `getPageBySlug(slug)` 🔓 | 单页（id, title, slug, content, updatedAt） |
| `getPublishedPages()` 🔓 | 已发布页面列表（sitemap 用） |
| `getPublishedPagesForSelect()` 🔓 | 供导航下拉选择的已发布页面 |

> 函数名是 `getPublishedPagesForSelect`（非 `getNavPages`）。

### 8.2 管理（Server Actions，均 `requireAdmin()`）

```typescript
createPage(formData) 👤   // title(1-200)、slug?(空则 makeSlug(title))、content(必填)、status('draft'|'published')
updatePage(id, formData) 👤
deletePage(id) 👤
// 三者均 revalidatePath('/', 'layout') + invalidate('pages','nav')（页面发布状态影响导航）
```

后台列表：`getAdminPages()` 👤、`getPageById(id)` 👤。

---

## 9. 导航 NavItems

前台导航为数据驱动，URL 配置项影响整站布局。

### 9.1 公开读取

| 函数 | 返回 |
|------|------|
| `getVisibleNavItems()` 🔓 | 前台导航项（`isVisible=true`，按 sortOrder 排序） |

后台：`getAdminNavItems()` 👤、`getNavItemById(id)` 👤。

### 9.2 管理（Server Actions，均 `requireAdmin()`）

```typescript
createNavItem(formData)   👤
updateNavItem(id, formData) 👤
deleteNavItem(id)         👤
// 三者均 revalidatePath('/', 'layout') + invalidate('nav')
```

`navItemSchema` 字段：`label`(1-50)、`type`('page'|'custom')、`href`(custom 必填)、`pageId`(page 必填)、`isVisible`('on')、`openInNewTab`('on')、`sortOrder`(整数)。

---

## 10. 友邻 Friends

### 10.1 公开

`getFriends()` 🔓 —— 仅 `isVisible=true` 的友邻。

`Server Action: submitFriendRequest(formData)` 🔓

```typescript
{
  name: string,            // 1-100
  url: string,             // 合法 URL
  avatar?: string,         // 合法 URL
  description?: string,    // ≤200
  email?: string,
  website?: string,        // Honeypot
}
// 写 status='pending'，返回 { success:true, message:'申请已提交，等待审核' }
// 副作用：notifyNewFriendRequest() 邮件通知（fire-and-forget）
```

### 10.2 管理（Server Actions，均 `requireAdmin()`）

| Action | 签名 / 说明 |
|--------|------|
| `reviewFriendRequest(requestId, action)` | `action: 'approve'\|'reject'`；approve 时取申请内容创建正式 friend（`sortOrder` 取当前 max+1），并置申请为 approved；reject 仅置状态 |
| `deleteFriendRequest(requestId)` | 删除申请记录 |
| `deleteFriend(friendId)` | 删除友邻，`redirect('/admin/friends')` |
| `toggleFriendVisibility(friendId, current)` | `current: boolean`，切换 `isVisible` |

读取：`getAdminFriends()` 👤、`getFriendRequests(status?)` 👤。

> 代码中**不存在** `createFriend` / `updateFriend` / `reorderFriends`。友邻只能通过审核申请产生，或删除/显隐。

---

## 11. 留言本 Guestbook

URL：`/guestbook`。

### 11.1 公开

`getGuestbookMessages(page=1, pageSize=20)` 🔓 —— 仅 `status='approved'`，按 `createdAt` 倒序；不返回 email/ipHash。

`Server Action: submitGuestbook(formData)` 🔓

```typescript
{
  nickname: string,      // 1-50
  email?: string,        // 邮箱格式, ≤100
  content: string,       // 1-500
  website?: string,      // Honeypot
}
// 写 status='pending'，revalidatePath('/guestbook')
// 返回 { success:true, message:'留言已提交，审核后将显示' }
```

### 11.2 管理（Server Actions，均 `requireAdmin()`）

| Action | 签名 / 说明 |
|--------|------|
| `reviewGuestbook(messageId, action)` | `action: 'approve'\|'reject'`，置 `status`；revalidate `/guestbook`、`/admin/guestbook`、`/` |
| `deleteGuestbook(messageId)` | 物理删除 |

读取：`getAdminGuestbookMessages(status?)` 👤。

> 函数名是 `reviewGuestbook` / `deleteGuestbook`（非 `...GuestbookMessage`）。

---

## 12. 评论 Comments

文章评论，挂在 `/articles/[slug]` 下，支持 `parentId` 嵌套。

### 12.1 公开读取

| 函数 | 返回 |
|------|------|
| `getApprovedComments(postId)` 🔓 | 该文章已审核评论（树形） |
| `getApprovedCommentCount(postId)` 🔓 | 已审核评论数 |

### 12.2 前台提交

`Server Action: submitComment(formData)` 🔓

```typescript
{
  postId: string,
  parentId?: string,
  nickname: string,    // 1-50
  email?: string,
  content: string,     // 1-500
  website?: string,    // Honeypot
}
```

行为：
- Honeypot 命中：静默成功，不写入。
- **博主登录后评论**：免审核，`status='approved'`、`isAdmin=true`，昵称取博主 name/username，`revalidatePath('/articles/[slug]','page')` + `invalidate('comments')`。
- **访客评论**：`status='pending'`，返回「审核后将显示」。
- 副作用：`notifyNewComment()`（fire-and-forget）。

### 12.3 管理（Server Actions，均 `requireAdmin()`）

| Action | 说明 |
|--------|------|
| `reviewComment(commentId, action)` | `action: 'approve'\|'reject'`；approve 时尝试通知父评论作者 |
| `deleteComment(commentId)` | **递归删除**该评论及所有子孙评论（BFS 收集后代 id 后批量删） |

读取：`getAdminComments(status?)` 👤。

---

## 13. 站点设置 Settings

单行表（`id=1`）。

### 13.1 公开

`getSiteSettings()` 🔓 —— 返回站点配置（siteName、siteDescription、authorName、authorBio、authorAvatar、socialLinks{github?,twitter?,email?}、footerText、seoKeywords、logoUrl 等）。

### 13.2 管理

`Server Action: updateSiteSettings(formData)` 👤

```typescript
{
  siteName,            // 1-100
  siteDescription?,    // ≤500
  authorName?,         // ≤100
  authorBio?,          // ≤2000
  authorAvatar?,
  footerText?,         // ≤200
  seoKeywords?,        // ≤500
  github?, twitter?, email?,   // 组装为 socialLinks
  logoUrl?,
}
// onConflictDoUpdate(id=1)；revalidatePath('/', 'layout') + invalidate('settings')
```

---

## 14. 文件上传 Upload

`POST /api/upload` 👤

| | |
|---|---|
| 鉴权 | 👤 管理员（`getCurrentUser().role === 'admin'`，否则 401 `UNAUTHORIZED`） |
| 类型 | `image/jpeg`、`image/png`、`image/webp`、`image/gif`（其他返回 415 `UNSUPPORTED_TYPE`） |
| 大小 | 默认 ≤ 5 MB（由 `MAX_UPLOAD_SIZE_MB` 环境变量配置；超限返回 413 `FILE_TOO_LARGE`） |

**请求**：`multipart/form-data`，字段 `file`。

**处理**（`src/lib/upload.ts`）：sharp 处理，原图限宽 1920px（`withoutEnlargement`），缩略图宽 400px；落盘后返回元数据。

**成功**：
```json
{
  "success": true,
  "data": {
    "url": "/uploads/2026/06/xxx.jpg",
    "thumbUrl": "/uploads/2026/06/xxx-thumb.jpg",
    "width": 1920,
    "height": 1280
  }
}
```

其他错误：未带文件返回 400 `NO_FILE`；未捕获异常返回 500 `INTERNAL_ERROR`。

---

## 15. SEO 资源

### 15.1 sitemap.xml

`src/app/sitemap.ts` 🔓（`force-dynamic`）。包含：
- 静态路由：`/`、`/articles`、`/moments`、`/gallery`、`/archive`、`/friends`、`/guestbook`、`/about`
- 所有已发布文章（`getPublishedPosts(1, 5000)`）→ `/articles/{slug}`
- 所有相册（`getAlbums(1, 500)`）→ `/gallery/{id}`
- 所有已发布页面（`getPublishedPages()`）

每条含 `lastModified`。`APP_URL` 环境变量决定域名。

### 15.2 robots.txt

`src/app/robots.ts` 🔓：

```
User-agent: *
Allow: /
Disallow: /admin
Disallow: /api
Disallow: /login
Disallow: /setup
Sitemap: {APP_URL}/sitemap.xml
```

> 代码中**不存在** `/api/revalidate` 路由。缓存失效统一在 Server Action 内通过 `revalidatePath()` + `invalidate(tag)` 完成。

---

## 16. 错误码参考

下表为代码中**实际使用**的错误码（带 HTTP 状态为 Route Handler 实际返回）：

| Code | HTTP | 含义 | 出现位置 |
|------|------|------|---------|
| `VALIDATION_ERROR` | 400 | 校验失败，含 fieldErrors | login / setup / upload |
| `INVALID_CREDENTIALS` | 401 | 用户名或密码错误 | login |
| `UNAUTHORIZED` | 401 | 未登录访问受保护资源 | upload |
| `NO_FILE` | 400 | 上传未带文件 | upload |
| `FILE_TOO_LARGE` | 413 | 上传超限 | upload |
| `UNSUPPORTED_TYPE` | 415 | 非允许的图片类型 | upload |
| `SETUP_ALREADY_DONE` | 403 | 引导已完成仍尝试初始化 | setup |
| `CONFLICT` | 409 | 用户名已被占用（setup 唯一性检查） | setup |
| `INTERNAL_ERROR` | 500 | 未捕获异常 | upload |

> `FORBIDDEN` / `NOT_FOUND` / `RATE_LIMITED` 在当前代码中**未实际使用**（本项目无鉴权失败区分、无限流实现），故不再列入。

---

## 附录：Server Actions vs Route Handlers

| 场景 | 选型 |
|------|------|
| 所有受保护的内容 CRUD（文章/页面/相册/瞬间/分类/导航/设置） | Server Action |
| 前台表单提交（留言、友邻申请、评论） | Server Action |
| 后台审核（留言/友邻/评论） | Server Action |
| 文件上传 | Route Handler（multipart） |
| 浏览量统计（避开 ISR 缓存） | Route Handler |
| 登录 / 登出 / 引导初始化 | Route Handler |
| sitemap / robots | Next 约定文件 |
| 数据读取 | Server Function（RSC 内 await） |

---

*文档版本：v3.0 · 如实反映代码 · 最后更新 2026-06-18*
