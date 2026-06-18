# 开发步骤文档 (Step-by-Step Guide)

> 从零搭建、部署并提交收录个人博客全栈应用 · v2
> 技术栈：Next.js 15 · React 19 · Drizzle ORM · PostgreSQL · Tailwind v4 · **Bun** · **Docker Compose**
>
> v2 变更：运行时 Bun、自托管 Docker、用户名/密码认证 + 引导初始化、SEO 收录提交流程。

---

## 目录

- [阶段一：环境与项目初始化](#阶段一环境与项目初始化)
- [阶段二：数据库设置](#阶段二数据库设置)
- [阶段三：认证与引导初始化](#阶段三认证与引导初始化)
- [阶段四：核心数据层](#阶段四核心数据层)
- [阶段五：公开页面](#阶段五公开页面)
- [阶段六：后台管理](#阶段六后台管理)
- [阶段七：文件上传](#阶段七文件上传)
- [阶段八：SEO 与收录](#阶段八seo-与收录)
- [阶段九：Docker Compose 部署](#阶段九docker-compose-部署)
- [阶段十：上线与维护](#阶段十上线与维护)
- [验收清单](#验收清单)

---

## 阶段一：环境与项目初始化

### 1.1 安装 Bun

```bash
# Windows (PowerShell)
powershell -c "irm bun.sh/install.ps1 | iex"

# macOS / Linux
curl -fsSL https://bun.sh/install | bash
```

验证：
```bash
bun --version    # ≥ 1.1
git --version
docker --version && docker compose version   # 部署用
```

### 1.2 创建项目

```bash
cd D:\code
bunx create-next-app@latest blog --typescript --tailwind --eslint --app --src-dir --import-alias "@/*"
cd blog
```

### 1.3 安装依赖（bun）

```bash
# 数据库
bun add drizzle-orm postgres
bun add -D drizzle-kit

# UI
bunx shadcn@latest init
bunx shadcn@latest add button card input label textarea badge dialog dropdown-menu table tabs avatar separator select tooltip sonner

# 校验/表单
bun add zod react-hook-form @hookform/resolvers

# MDX
bun add @next/mdx @mdx-js/loader @mdx-js/react @types/mdx

# 图片
bun add sharp

# 工具
bun add date-fns lucide-react slugify
bun add -D @types/slugify prettier prettier-plugin-tailwindcss
```

> **不安装**：`next-auth`、`@auth/*`、`@simplewebauthn/*`、`bcrypt`（用 `Bun.password` 替代）。

### 1.4 package.json scripts

```jsonc
{
  "scripts": {
    "dev": "next dev --turbopack",
    "dev:bun": "bun --bun run dev",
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

### 1.5 环境变量

```bash
# .env.example（提交）
DATABASE_URL=postgresql://blog:blog@localhost:5432/blog
SESSION_SECRET=                      # 生成：bun -e "console.log(crypto.randomUUID()+crypto.randomUUID())"
APP_URL=http://localhost:3000
UPLOAD_DIR=./data/uploads
MAX_UPLOAD_SIZE_MB=5
SETUP_COMPLETED=                     # 引导完成后置 true
```

```bash
cp .env.example .env.local
# 填入真实值
```

`.gitignore` 确认含：`node_modules/` `.next/` `.env*.local` `data/uploads/`。

---

## 阶段二：数据库设置

### 2.1 本地 PostgreSQL（Docker）

```yaml
# docker-compose.yml（开发用精简版，部署版见阶段九）
services:
  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: blog
      POSTGRES_PASSWORD: blog
      POSTGRES_DB: blog
    ports: ["5432:5432"]
    volumes: [pgdata:/var/lib/postgresql/data]
volumes: { pgdata: {} }
```

```bash
docker compose up -d postgres
```

### 2.2 Drizzle 配置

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

### 2.3 编写 Schema

> **完整 schema 见 [`docs/architecture/ARCHITECTURE.md`](../architecture/ARCHITECTURE.md) 第 4 节**。创建 `src/lib/db/schema.ts`，含表：users / sessions / passwordResets / posts / categories / tags / postCategories / postTags / albums / photos / pages / guestbookMessages / friends / friendRequests / siteSettings / pluginStorage。

### 2.4 迁移

```bash
bun db:generate     # 生成 SQL
# 审查 .sql 文件
bun db:migrate      # 应用
bun db:studio       # 验证
```

---

## 阶段三：认证与引导初始化

### 3.1 DB Client（Bun 适配，自托管可多连接）

```typescript
// src/lib/db/index.ts
import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as schema from './schema'

const globalForDb = globalThis as unknown as { client?: ReturnType<typeof postgres> }
const client = globalForDb.client ?? postgres(process.env.DATABASE_URL!, {
  max: 10,                // 自托管常驻进程，可多连接
  idle_timeout: 20,
})
if (process.env.NODE_ENV !== 'production') globalForDb.client = client
export const db = drizzle(client, { schema })
```

### 3.2 认证核心（用户名/密码 + Bun.password）

```typescript
// src/lib/auth.ts
import { cookies } from 'next/headers'
import { db } from '@/lib/db'
import { sessions, users } from '@/lib/db/schema'
import { eq, and, gt } from 'drizzle-orm'
import crypto from 'crypto'

// 密码哈希（Bun 原生 bcrypt）
export async function hashPassword(plain: string) {
  return Bun.password.hash(plain, { algorithm: 'bcrypt', cost: 10 })
}
export async function verifyPassword(plain: string, hash: string) {
  return Bun.password.verify(plain, hash)
}

// 创建 session
export async function createSession(userId: string) {
  const token = crypto.randomUUID() + crypto.randomUUID()
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 天
  await db.insert(sessions).values({ userId, token, expiresAt })
  cookies().set('session', token, {
    httpOnly: true, secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax', expires: expiresAt,
  })
}

// 获取当前用户
export async function getCurrentUser() {
  const token = cookies().get('session')?.value
  if (!token) return null
  const [row] = await db.select({ user: users })
    .from(sessions).innerJoin(users, eq(sessions.userId, users.id))
    .where(and(eq(sessions.token, token), gt(sessions.expiresAt, new Date()))).limit(1)
  return row?.user ?? null
}

export async function requireAdmin() {
  const user = await getCurrentUser()
  if (!user || user.role !== 'admin') redirect('/login')
  return user
}
```

### 3.3 引导初始化判断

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

### 3.4 中间件（认证 + 引导守卫）

```typescript
// src/middleware.ts
import { NextResponse, type NextRequest } from 'next/server'

const PUBLIC = ['/', '/diary', '/gallery', '/archive', '/friends', '/guestbook', '/about', '/login', '/setup']
const STATIC = ['/_next', '/uploads', '/favicon', '/sitemap', '/robots']

export async function middleware(req: NextRequest) {
  const path = req.nextUrl.pathname

  // 引导未完成：除 setup 外全部重定向
  const setupDone = process.env.SETUP_COMPLETED === 'true'  // 简化；实际查 DB 缓存
  if (!setupDone && !path.startsWith('/setup') && !path.startsWith('/api/setup')
      && !STATIC.some(s => path.startsWith(s))) {
    // 进一步查 DB 确认（避免每次请求都查，可用内存缓存）
    return NextResponse.redirect(new URL('/setup', req.url))
  }

  // 保护后台
  if (path.startsWith('/admin') || path.startsWith('/api/admin')) {
    const token = req.cookies.get('session')?.value
    if (!token) return NextResponse.redirect(new URL('/login', req.url))
  }
  return NextResponse.next()
}

export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'] }
```

### 3.5 引导页与登录页

```tsx
// src/app/(auth)/setup/page.tsx —— 多步表单：站点信息 → 管理员账号
// 提交到 POST /api/setup（校验无管理员 → bcrypt → 建 user + settings + session）

// src/app/(auth)/login/page.tsx —— 用户名 + 密码表单
// 提交到 POST /api/auth/login
```

```typescript
// src/app/api/setup/route.ts
export async function POST(req: Request) {
  if (!(await isSetupRequired()))
    return Response.json({ success: false, error: { code: 'SETUP_ALREADY_DONE' } }, { status: 403 })
  // 校验入参 → hashPassword → 创建 user + siteSettings → createSession
  // 返回 redirectTo: /admin
}
```

---

## 阶段四：核心数据层

### 4.1 Queries 层

按模块拆分到 `src/lib/db/queries/`：posts / categories / tags / albums / pages / friends / guestbook / settings。

```typescript
// src/lib/db/queries/posts.ts（示例）
import { db } from '@/lib/db'
import { posts } from '@/lib/db/schema'
import { desc, eq } from 'drizzle-orm'

export async function getPublishedPosts(page = 1, pageSize = 10) {
  return db.select().from(posts)
    .where(eq(posts.status, 'published'))
    .orderBy(desc(posts.publishedAt))
    .limit(pageSize).offset((page - 1) * pageSize)
}
```

> **完整接口签名见 [`docs/api/API.md`](../api/API.md)**。

---

## 阶段五：公开页面

> 设计规范见 [`docs/frontend/FRONTEND.md`](../frontend/FRONTEND.md)。布局组件从主题解析（见阶段插件/主题）。

### 5.1 全局布局

```tsx
// src/app/(public)/layout.tsx
import { Header, Footer } from '@/lib/theme'   // 从当前主题解析
export default function PublicLayout({ children }) {
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only ...">跳到主内容</a>
      <Header navItems={...} currentPath={...} />
      <main id="main">{children}</main>
      <Footer settings={...} />
    </>
  )
}
```

### 5.2 各页面

| 页面 | 路径 | 渲染 |
|------|------|------|
| 首页 | `(public)/page.tsx` | SSR + 缓存 |
| 日记列表 | `(public)/diary/page.tsx` | SSR |
| 日记详情 | `(public)/diary/[slug]/page.tsx` | SSG（generateStaticParams）+ SSR |
| 相册 | `(public)/gallery/[id]/page.tsx` | SSR |
| 归档 | `(public)/archive/page.tsx` | SSR |
| 分类 | `(public)/category/[slug]/page.tsx` | SSR |
| 关于我 | `(public)/about/page.tsx` | SSR |
| 友邻 | `(public)/friends/page.tsx` | SSR |
| 留言本 | `(public)/guestbook/page.tsx` | SSR（动态） |

日记详情 SEO 元数据：
```tsx
export async function generateMetadata({ params }) {
  const post = await getPostBySlug(params.slug)
  return {
    title: post.seoTitle ?? post.title,
    description: post.seoDescription ?? post.excerpt,
    alternates: { canonical: post.canonicalUrl ?? `/diary/${post.slug}` },
    openGraph: { type: 'article', images: post.coverImage ? [post.coverImage] : [] },
  }
}
```

---

## 阶段六：后台管理

```tsx
// src/app/(admin)/admin/layout.tsx
import { requireAdmin } from '@/lib/auth'
export default async function AdminLayout({ children }) {
  await requireAdmin()
  return <AdminShell>{children}</AdminShell>
}
```

各管理页面：仪表盘、日记 CRUD（含 MDX 编辑器）、相册上传、分类标签、自定义页面、友邻审核、留言审核、站点设置、账号设置（改密码/资料）。接口见 [API 文档](../api/API.md)。

---

## 阶段七：文件上传

```typescript
// src/lib/upload.ts（sharp 生成原图 + 缩略图，存 data/uploads/）
// src/app/api/upload/route.ts（POST，需 admin）
```

> 完整实现见 [API 文档](../api/API.md) 第 11 节。

---

## 阶段八：SEO 与收录

### 8.1 全局 Metadata

```typescript
// src/app/layout.tsx
export const metadata = {
  title: { default: '我的博客', template: '%s · 我的博客' },
  metadataBase: new URL(process.env.APP_URL!),
}
```

### 8.2 sitemap.xml（动态）

```typescript
// src/app/sitemap.ts
import { getPublishedPosts } from '@/lib/db/queries/posts'
export default async function sitemap() {
  const posts = await getPublishedPosts(1, 1000)
  const base = process.env.APP_URL
  const statics = ['', '/diary', '/gallery', '/archive', '/about', '/friends', '/guestbook']
    .map(p => ({ url: `${base}${p}`, lastModified: new Date() }))
  return [...statics, ...posts.map(p => ({ url: `${base}/diary/${p.slug}`, lastModified: p.updatedAt }))]
}
```

### 8.3 robots.txt

```typescript
// src/app/robots.ts
export default function robots() {
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/admin', '/api/admin', '/login', '/setup'] },
    sitemap: `${process.env.APP_URL}/sitemap.xml`,
  }
}
```

### 8.4 JSON-LD 结构化数据

在日记详情页注入 `BlogPosting`、首页注入 `WebSite` + `Person`、面包屑注入 `BreadcrumbList`（见架构文档 10.2）。

### 8.5 收录提交（部署后，阶段九完成后做）

1. 确保域名 HTTPS 生效
2. 访问 `https://你的域名/sitemap.xml` 确认可访问
3. **Google**：[Search Console](https://search.google.com/search-console) → 添加资源 → 验证（DNS/HTML）→ 提交 sitemap
4. **Bing**：[Bing Webmaster Tools](https://www.bing.com/webmasters) → 添加站点 → 提交 sitemap
5. **百度**（国内）：[搜索资源平台](https://ziyuan.baidu.com) → 添加站点 → 验证 → 提交链接
6. **验证结构化数据**：[Rich Results Test](https://search.google.com/test/rich-results) 输入日记 URL 检查
7. 后续 1-2 周观察索引量增长

---

## 阶段九：Docker Compose 部署

### 9.1 Dockerfile（Bun 多阶段构建）

```dockerfile
# Dockerfile
FROM oven/bun:1 AS base
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile
COPY . .
RUN bun run build

FROM oven/bun:1-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=base /app/.next/standalone ./
COPY --from=base /app/.next/static ./.next/static
COPY --from=base /app/public ./public
EXPOSE 3000
CMD ["bun", "run", "server.js"]
```

> 需在 `next.config.ts` 开启 `output: 'standalone'`。

### 9.2 docker-compose.yml（生产）

```yaml
services:
  app:
    build: .
    env_file: .env
    volumes:
      - uploads:/app/data/uploads
    depends_on: [postgres]
    restart: unless-stopped

  postgres:
    image: postgres:16-alpine
    environment:
      POSTGRES_USER: ${DB_USER:-blog}
      POSTGRES_PASSWORD: ${DB_PASSWORD}
      POSTGRES_DB: ${DB_NAME:-blog}
    volumes: [pgdata:/var/lib/postgresql/data]
    restart: unless-stopped

  nginx:
    image: nginx:alpine
    ports: ["80:80", "443:443"]
    volumes:
      - ./nginx.conf:/etc/nginx/conf.d/default.conf:ro
      - certs:/etc/nginx/certs:ro
      - ./certbot/www:/var/www/certbot:ro
    depends_on: [app]
    restart: unless-stopped

volumes:
  uploads: {}
  pgdata: {}
  certs: {}
```

### 9.3 nginx.conf（反代 + HTTPS + 静态）

```nginx
server {
    listen 80;
    server_name your-blog.com;
    # Let's Encrypt 验证
    location /.well-known/acme-challenge/ { root /var/www/certbot; }
    location / { return 301 https://$host$request_uri; }
}
server {
    listen 443 ssl http2;
    server_name your-blog.com;
    ssl_certificate     /etc/nginx/certs/fullchain.pem;
    ssl_certificate_key /etc/nginx/certs/privkey.pem;

    client_max_body_size 6m;          # 允许上传（5MB + 余量）

    # 上传图片直接由 nginx 服务（可选）
    location /uploads/ {
        alias /app/data/uploads/;
        expires 1y; add_header Cache-Control "public, immutable";
    }

    location / {
        proxy_pass http://app:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

### 9.4 生产环境变量（服务器 .env）

```bash
DATABASE_URL=postgresql://blog:强密码@postgres:5432/blog
DB_PASSWORD=强密码
SESSION_SECRET=随机64字符
APP_URL=https://your-blog.com
UPLOAD_DIR=/app/data/uploads
MAX_UPLOAD_SIZE_MB=5
SETUP_COMPLETED=           # 首次引导完成后置 true
```

### 9.5 部署步骤

```bash
# 1. 服务器装 Docker
# 2. 克隆代码
git clone <repo> && cd blog

# 3. 配置 .env（填入生产值）

# 4. （首次）申请 HTTPS 证书（certbot），或用 Caddy 自动 HTTPS
docker compose run --rm certbot certonly --webroot -w /var/www/certbot -d your-blog.com

# 5. 构建启动
docker compose up -d --build

# 6. 执行数据库迁移（首次）
docker compose exec app bun db:migrate

# 7. 访问 https://your-blog.com → 自动跳引导页 → 设置管理员
```

### 9.6 完成后设置

引导初始化完成后，编辑 `.env` 设 `SETUP_COMPLETED=true`，重启：
```bash
docker compose restart app
```

---

## 阶段十：上线与维护

### 10.1 更新部署

```bash
git pull
docker compose up -d --build
docker compose exec app bun db:migrate   # 有新迁移时
```

### 10.2 备份

```bash
# 数据库
docker compose exec postgres pg_dump -U blog blog > backup_$(date +%F).sql

# 图片
docker run --rm -v blog_uploads:/data -v $PWD:/backup alpine tar czf /backup/uploads.tar.gz -C /data .

# 定时任务（crontab）
0 3 * * * cd /path/blog && ./backup.sh
```

### 10.3 收录监控

- Google Search Console：观察索引页数、搜索关键词、点击
- 定期提交新增日记的 URL（加速收录）
- 用 Rich Results Test 检查新内容结构化数据

### 10.4 日志

```bash
docker compose logs -f app      # 应用日志
docker compose logs -f nginx    # 访问日志
```

---

## 验收清单

### 功能
- [ ] 首次访问跳引导页，能设置管理员账号
- [ ] 引导完成后 `SETUP_COMPLETED` 生效，引导页 403
- [ ] 登录/登出正常，密码错误不泄露具体原因
- [ ] 后台日记/相册/页面/分类 CRUD
- [ ] 相册图片上传成功，缩略图生成
- [ ] 访客能提交留言/友邻申请，状态为 pending
- [ ] 后台审核通过后前台显示
- [ ] 站点设置更新后全站生效

### 非功能 / 部署
- [ ] `docker compose up -d` 一键启动
- [ ] HTTPS 正常（证书有效）
- [ ] 持久卷：重启后图片和数据库不丢
- [ ] 数据库备份脚本可用

### SEO 收录
- [ ] sitemap.xml 可访问且内容正确
- [ ] robots.txt 正确（禁 admin）
- [ ] 日记详情有 OG 标签 + canonical
- [ ] JSON-LD 通过 Rich Results Test
- [ ] 已提交 Google Search Console
- [ ] 已提交 Bing Webmaster
- [ ] （国内）已提交百度搜索资源平台
- [ ] SSR 源码含完整内容（`curl` 首页能看到文章 HTML，非空壳）

---

*文档版本：v2.0 · Bun · Docker Compose · 最后更新 2026-06-15*
