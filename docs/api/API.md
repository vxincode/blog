# API 文档 (API Reference)

> 个人博客全栈应用 · 接口规范 v2
> Next.js 15 Route Handlers · Server Actions · Drizzle ORM · Bun
>
> v2 变更：认证改为用户名/密码；新增引导初始化接口；新增插件 Hook API；去掉 OAuth/Passkey。

---

## 目录

1. [通用约定](#1-通用约定)
2. [引导初始化 Setup](#2-引导初始化-setup)
3. [认证 Auth](#3-认证-auth)
4. [日记 Posts](#4-日记-posts)
5. [相册 Albums](#5-相册-albums)
6. [分类与标签](#6-分类与标签)
7. [自定义页面 Pages](#7-自定义页面-pages)
8. [友邻 Friends](#8-友邻-friends)
9. [留言本 Guestbook](#9-留言本-guestbook)
10. [站点设置 Settings](#10-站点设置-settings)
11. [文件上传 Upload](#11-文件上传-upload)
12. [SEO 资源](#12-seo-资源)
13. [插件 Hook API](#13-插件-hook-api)
14. [错误码参考](#14-错误码参考)

---

## 1. 通用约定

### 接口形态

| 类型 | 场景 | 调用 |
|------|------|------|
| **Server Action** | 表单、数据变更、受保护操作 | `<form action={fn}>` 或客户端调用 |
| **Route Handler** | 文件上传、动态资源（sitemap/robots）| HTTP `/api/*` |

### 响应信封

```typescript
{ success: true, data: T }
{ success: false, error: { code, message, fieldErrors? } }
```

### 鉴权标记

| 标记 | 含义 |
|------|------|
| 🔓 公开 | 无需认证 |
| 🛠️ 仅未初始化 | 仅在数据库无管理员时可访问 |
| 👤 管理员 | 需 admin session |

### 分页参数

| 参数 | 默认 | 说明 |
|------|------|------|
| `page` | 1 | 页码 |
| `pageSize` | 10 | 每页，最大 50 |

```json
{ "data": [...], "pagination": { "page": 1, "pageSize": 10, "total": 42, "totalPages": 5 } }
```

---

## 2. 引导初始化 Setup

### 2.1 检测是否需要初始化

`Server Function: isSetupRequired()`

| | |
|---|---|
| 鉴权 | 🔓 公开 |

```typescript
// 返回
boolean  // true 表示需要初始化（user 表为空且未设 SETUP_COMPLETED）
```

### 2.2 完成初始化

`POST /api/setup`

| | |
|---|---|
| 鉴权 | 🛠️ 仅未初始化 |
| 限流 | 3 次/小时/IP |

**请求**：
```json
{
  "siteName": "我的博客",
  "siteDescription": "...",
  "username": "admin",
  "email": "admin@example.com",
  "password": "至少8位含字母数字",
  "confirmPassword": "同上"
}
```

**校验**：
- `user` 表必须为空（防重放/劫持）
- username: `^[a-zA-Z0-9_]{3,50}$`，唯一
- email: 合法邮箱格式
- password: ≥ 8 字符，建议含字母+数字

**处理**：
1. bcrypt 哈希密码（`Bun.password.hash`）
2. 创建 admin user
3. 写 `site_settings`
4. 创建 session，返回 cookie

**响应**：
```json
{ "success": true, "data": { "userId": "uuid", "redirectTo": "/admin" } }
```

---

## 3. 认证 Auth

### 3.1 登录

`POST /api/auth/login`

| | |
|---|---|
| 鉴权 | 🔓 公开 |
| 限流 | 5 次/分钟/IP（防爆破） |

**请求**：
```json
{ "username": "admin", "password": "明文密码" }
```

**处理**：
1. 按 username 查 user
2. `Bun.password.verify(密码, passwordHash)`
3. 失败统一返回「用户名或密码错误」（不区分，防枚举）
4. 成功：创建 session（`sessions` 表），写 HttpOnly cookie

**响应**：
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
| 鉴权 | 👤 已登录 |

删除 session 记录 + 清除 cookie。

### 3.3 获取当前用户

`Server Function: getCurrentUser()`

```typescript
type User = {
  id: string
  username: string
  email: string
  name: string | null
  avatar: string | null
  role: 'admin'
} | null
```

### 3.4 修改密码

`Server Action: changePassword(input)` 👤

```typescript
{ currentPassword: string, newPassword: string }
// 验证旧密码 → 哈希新密码 → 更新
// 副作用：使其他 session 失效（可选）
```

### 3.5 更新个人资料

`Server Action: updateProfile(input)` 👤

```typescript
{ name?: string, email?: string, avatar?: string, bio?: string }
```

### 3.6 找回密码（邮箱，可选功能）

`POST /api/auth/forgot-password` 🔓

```json
{ "email": "admin@example.com" }
// 生成 token 写 password_resets（有效期 1 小时）
// 发送重置邮件（需配置 SMTP）
```

`POST /api/auth/reset-password` 🔓

```json
{ "token": "...", "newPassword": "..." }
// 校验 token 未过期未使用 → 更新密码 → 标记 token 已用
```

---

## 4. 日记 Posts

### 4.1 公开

#### 列表

`Server Function: getPosts(options)` 🔓

```typescript
type Options = { page?, pageSize?, categoryId?, tagId? }
// 返回 status='published'
type Post = {
  id, title, slug, excerpt, coverImage,
  publishedAt, readingTime,
  categories: Category[], tags: Tag[]
}
```

#### 详情

`Server Function: getPostBySlug(slug)` 🔓

```typescript
{
  id, title, slug, content,  // MDX
  coverImage, publishedAt, updatedAt, viewCount,
  categories, tags,
  prev: PostSummary | null,
  next: PostSummary | null,
  // SEO
  seoTitle, seoDescription, canonicalUrl,
}
```

#### 归档

`Server Function: getArchive()` 🔓

```typescript
// 按年月分组
{ year, months: { month, count, posts: [{ id, title, slug, publishedAt }] } }[]
```

### 4.2 管理

| 接口 | 鉴权 | 说明 |
|------|:---:|------|
| `getAdminPosts(options)` | 👤 | 含草稿 |
| `createPost(input)` | 👤 | 详见下方 |
| `updatePost(id, input)` | 👤 | |
| `deletePost(id)` | 👤 | 级联删除关联；revalidatePath |

```typescript
type CreatePostInput = {
  title: string                  // 1-200
  slug: string                   // ^[a-z0-9-]+$, 唯一
  excerpt?: string               // ≤ 300
  content: string                // MDX
  coverImage?: string
  status: 'draft' | 'published'
  isPinned?: boolean
  publishedAt?: string           // published 时必填
  categoryIds?: string[]
  tagIds?: string[]
  // SEO
  seoTitle?: string
  seoDescription?: string
  canonicalUrl?: string
}
```

---

## 5. 相册 Albums

### 5.1 公开

| 接口 | 返回 |
|------|------|
| `getAlbums(options)` 🔓 | 相册列表（含封面、照片数），仅 published |
| `getAlbumById(id)` 🔓 | 相册 + 全部照片 |

### 5.2 管理

| 接口 | 说明 |
|------|------|
| `createAlbum({ title, description?, status, publishedAt? })` 👤 | |
| `updateAlbum(id, input)` 👤 | |
| `deleteAlbum(id)` 👤 | 级联删照片记录 |
| `addPhotos(albumId, photos[])` 👤 | 批量加照片 |
| `updatePhoto(photoId, { caption?, sortOrder? })` 👤 | |
| `deletePhoto(photoId)` 👤 | |
| `setAlbumCover(albumId, photoId)` 👤 | |

---

## 6. 分类与标签

### 6.1 公开

| 接口 | 返回 |
|------|------|
| `getCategories()` 🔓 | 分类含 postCount |
| `getTags()` 🔓 | 标签含 postCount |
| `getPostsByCategory(slug, options)` 🔓 | 复用日记列表 |

### 6.2 管理

```typescript
createCategory({ name, slug, description? }) 👤   // slug 唯一
updateCategory(id, input) 👤 / deleteCategory(id) 👤
createTag({ name, slug }) 👤 / deleteTag(id) 👤
```

---

## 7. 自定义页面 Pages

### 7.1 公开

| 接口 | 返回 |
|------|------|
| `getPageBySlug(slug)` 🔓 | { id, title, slug, content, updatedAt } |
| `getNavPages()` 🔓 | showInNav=true 的列表 |

### 7.2 管理

```typescript
createPage({ title, slug, content, status, showInNav?, sortOrder? }) 👤
updatePage(id, input) 👤 / deletePage(id) 👤
```

---

## 8. 友邻 Friends

### 8.1 公开

#### 列表

`Server Function: getFriends()` 🔓

```typescript
type Friend = { id, name, url, avatar, description }  // 仅 isVisible=true
```

#### 提交申请

`Server Action: submitFriendRequest(input)` 🔓（限流 5 次/分钟/IP）

```typescript
{
  name: string,            // 1-100
  url: string,             // 合法 URL
  avatar?: string,
  description?: string,    // ≤ 200
  email?: string,
  website?: string,        // Honeypot（应为空）
}
// 返回 { status: 'pending' }
```

### 8.2 管理

| 接口 | 说明 |
|------|------|
| `getFriendRequests(status?)` 👤 | 含 ipHash、email |
| `reviewFriendRequest(requestId, 'approve'\|'reject')` 👤 | approve 转为 friend |
| `createFriend/updateFriend/deleteFriend` 👤 | CRUD |
| `reorderFriends(items)` 👤 | 批量改 sortOrder |

---

## 9. 留言本 Guestbook

### 9.1 公开

#### 列表

`Server Function: getGuestbookMessages(options)` 🔓

```typescript
// 仅 status='approved'，按 createdAt DESC
type Message = { id, nickname, content, createdAt }
// 不返回 email/ipHash/userAgent
```

#### 提交留言

`Server Action: submitGuestbook(input)` 🔓（限流 5 次/分钟/IP）

```typescript
{
  nickname: string,      // 1-50
  email?: string,
  content: string,       // 1-500
  website?: string,      // Honeypot
}
// 写 status='pending'，返回「待审核」提示
```

### 9.2 管理

| 接口 | 说明 |
|------|------|
| `getAdminGuestbookMessages(status?)` 👤 | 全字段 |
| `reviewGuestbookMessage(id, 'approve'\|'reject')` 👤 | approve → revalidatePath('/guestbook') |
| `deleteGuestbookMessage(id)` 👤 | 物理删除 |

---

## 10. 站点设置 Settings

### 10.1 公开

`Server Function: getSiteSettings()` 🔓

```typescript
{
  siteName, siteDescription,
  authorName, authorBio, authorAvatar,
  socialLinks: { github?, twitter?, email?, ... },
  footerText, seoKeywords,
}
```

### 10.2 管理

`Server Action: updateSiteSettings(input)` 👤

```typescript
{
  siteName?, siteDescription?, authorName?, authorBio?, authorAvatar?,
  socialLinks?, footerText?, seoKeywords?
}
// 副作用：revalidatePath('/*') 全站失效
```

---

## 11. 文件上传 Upload

### 11.1 上传图片

`POST /api/upload` 👤（限流 20 次/分钟）

| 规则 | 值 |
|------|-----|
| 类型 | jpg/jpeg/png/webp/gif |
| 大小 | ≤ 5 MB |
| Magic number | 校验真实类型 |

**请求**：`multipart/form-data`，字段 `file`

**处理**：sharp 生成原图（≤1920px）+ 缩略图（400px），存 `/app/data/uploads/{yyyy}/{mm}/`

**响应**：
```json
{
  "success": true,
  "data": {
    "url": "/uploads/2026/06/xxx.jpg",
    "thumbUrl": "/uploads/2026/06/xxx-thumb.jpg",
    "width": 1920, "height": 1280
  }
}
```

---

## 12. SEO 资源

### 12.1 sitemap.xml

`GET /sitemap.xml` 🔓

动态生成，包含：
- 静态路由（首页、日记列表、相册、归档、关于、友邻、留言本）
- 所有已发布日记
- 所有已发布相册
- 所有已发布自定义页面
- 分类页

每条含 `lastModified`。内容更新时自动反映（基于 `updatedAt`）。

### 12.2 robots.txt

`GET /robots.txt` 🔓

```
User-agent: *
Allow: /
Disallow: /admin
Disallow: /api/admin
Disallow: /login
Disallow: /setup

Sitemap: https://your-blog.com/sitemap.xml
```

### 12.3 重新验证

`POST /api/revalidate` 👤

```json
{ "path": "/diary" }   // 或 { "tag": "post-xxx" }
```

---

## 13. 插件 Hook API

> 插件通过 Hook 扩展系统。完整开发指南见 [插件开发文档](../plugins/PLUGIN_DEV.md)。本节是接口规范。

### 13.1 Hook 注册

```typescript
// 插件 index.ts
import type { PluginConfig } from '@/lib/plugins/types'

export default {
  name: 'my-plugin',
  version: '1.0.0',
  hooks: {
    onInit: async (ctx) => { /* ... */ },
    onRenderPost: async (post, ctx) => { /* 返回增强后的 post */ },
  },
} satisfies PluginConfig
```

### 13.2 Hook 规范

| Hook | 签名 | 时机 | 返回影响 |
|------|------|------|---------|
| `onInit` | `(ctx) => Promise<void>` | 应用启动 | 初始化数据 |
| `onBuild` | `(ctx) => Promise<void>` | 构建期 | 生成静态资源 |
| `extendSchema` | `(builder) => SchemaExtension` | 构建期 | 合并到主 schema |
| `registerApiRoutes` | `(router) => void` | 启动期 | 注册 `/api/plugin/<name>/*` |
| `registerNavItems` | `() => NavItem[]` | 渲染期 | 导航加菜单项 |
| `registerWidgets` | `() => Widget[]` | 渲染期 | 首页/侧边栏加区块 |
| `onRenderPost` | `(post, ctx) => Promise<Post>` | 渲染日记 | 改写文章 |
| `onUserCreated` | `(user, ctx) => Promise<void>` | 用户创建后 | 发邮件等 |
| `onGuestbookSubmit` | `(message, ctx) => Promise<void>` | 留言提交后 | 反垃圾、通知 |
| `onPostPublished` | `(post, ctx) => Promise<void>` | 日记发布后 | 推送、索引 |
| `registerAdminPages` | `() => AdminPage[]` | 后台 | 加管理页面 |

### 13.3 Hook Context

每个 Hook 收到统一的 `ctx`：

```typescript
type HookContext = {
  db: typeof import('@/lib/db').db       // 数据库
  pluginStore: PluginStore                // 插件 KV 存储
  config: Record<string, unknown>         // 插件配置
  logger: Console
}
```

### 13.4 插件 API 路由

插件用 `registerApiRoutes` 注册的路由前缀为 `/api/plugin/<plugin-name>/`：

```typescript
registerApiRoutes: (router) => {
  router.get('/stats', handler)    // → GET /api/plugin/my-plugin/stats
  router.post('/sync', handler)    // → POST /api/plugin/my-plugin/sync
}
```

### 13.5 插件存储 API

```typescript
// lib/plugins/store.ts
pluginStore.set(pluginName, key, value)   // 写 jsonb
pluginStore.get(pluginName, key)
pluginStore.delete(pluginName, key)
pluginStore.list(pluginName)              // 返回该插件所有 KV
```

---

## 14. 错误码参考

| Code | HTTP | 含义 |
|------|------|------|
| `VALIDATION_ERROR` | 400 | 校验失败，含 fieldErrors |
| `INVALID_CREDENTIALS` | 401 | 用户名或密码错误 |
| `UNAUTHORIZED` | 401 | 未登录访问受保护资源 |
| `FORBIDDEN` | 403 | 权限不足 |
| `NOT_FOUND` | 404 | 资源不存在 |
| `CONFLICT` | 409 | 唯一约束冲突（slug 重复等） |
| `RATE_LIMITED` | 429 | 超过限流 |
| `FILE_TOO_LARGE` | 413 | 上传超 5MB |
| `UNSUPPORTED_TYPE` | 415 | 非图片类型 |
| `SETUP_ALREADY_DONE` | 403 | 引导已完成仍尝试初始化 |
| `INTERNAL_ERROR` | 500 | 未捕获异常 |

---

## 附录：Server Actions vs Route Handlers

| 场景 | 选型 |
|------|------|
| 表单（留言、友邻申请、登录） | Server Action |
| 内容 CRUD | Server Action |
| 文件上传 | Route Handler |
| sitemap/robots | Route Handler（Next 内置约定文件） |
| 缓存失效 | Route Handler |
| 插件动态路由 | Route Handler |
| 数据读取 | Server Function（RSC 内 await） |

---

*文档版本：v2.0 · 最后更新 2026-06-15*
