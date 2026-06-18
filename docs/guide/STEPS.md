# 博客运行与部署指南 (Run & Deploy Guide)

> 运行、构建并部署已有博客项目（D:/code/blog）· v3.0
> 技术栈：Next.js 16.2.9 · React 19.2.4 · Drizzle ORM · PostgreSQL 16 · Tailwind v4 · shadcn/ui · Bun
>
> 这是「如何把现有项目跑起来并部署上线」的指南，不是从零 create-next-app 教程。项目代码已完整存在于仓库中，下文仅描述实际代码状态与可执行步骤。

---

## 目录

- [一、技术栈速览（实际代码）](#一技术栈速览实际代码)
- [二、环境准备](#二环境准备)
- [三、本地开发启动](#三本地开发启动)
- [四、本地数据库（PostgreSQL）](#四本地数据库postgresql)
- [五、环境变量（.env.local）](#五环境变量envlocal)
- [六、认证与引导（实际实现）](#六认证与引导实际实现)
- [七、常用脚本（scripts/）](#七常用脚本scripts)
- [八、代码结构要点（实际文件）](#八代码结构要点实际文件)
- [九、SEO 实际实现](#九seo-实际实现)
- [十、生产部署（docker compose）](#十生产部署docker-compose)
- [十一、上线流程（端到端）](#十一上线流程端到端)
- [十二、上线后维护](#十二上线后维护)
- [十三、验收清单](#十三验收清单)

---

## 一、技术栈速览（实际代码）

> 以下均为 `package.json` 与源码的真实依赖，与原 v2 文档差异较大。

| 维度 | 实际值 |
|---|---|
| 框架 | Next.js **16.2.9**（App Router + Turbopack，`output: 'standalone'`） |
| 运行时 | Bun（构建与运行均使用，`CMD ["bun","run","server.js"]`） |
| React | 19.2.4 |
| ORM | drizzle-orm 0.45 + drizzle-kit 0.31 |
| 数据库 | PostgreSQL 16（`postgres` 驱动） |
| 缓存 | Redis 7（ioredis，可选；本地留空则直连 DB） |
| UI | Tailwind v4 + shadcn/ui + lucide-react + @base-ui/react + tw-animate-css |
| 富文本编辑 | @wangeditor-next/editor（后台），**不是 MDX** |
| 内容渲染 | `marked` + `@shikijs/rehype`（代码高亮）+ `sanitize-html`（XSS 净化） |
| 图片 | sharp 0.35 + next/image |
| 认证 | **bcryptjs**（用户名/密码）+ 自管 sessions 表 + cookie |
| 邮件 | nodemailer（可选，留空静默跳过） |
| 中间件 | **`src/proxy.ts`**（Next.js 16 用 `proxy.ts` 取代 `middleware.ts`） |
| 部署 | Docker Compose（app + postgres + redis + certbot + nginx） |

> 纠偏：项目 **未安装** `@next/mdx`、`next-auth`、`@auth/*`、`@simplewebauthn/*`、`bcrypt`，认证 **不使用 `Bun.password`**（用的是 `bcryptjs`）。不存在 `lib/theme` 主题系统，也不存在 `diary/`、`category/[slug]` 等路由。

---

## 二、环境准备

### 2.1 安装 Bun

```bash
# Windows (PowerShell)
powershell -c "irm bun.sh/install.ps1 | iex"

# macOS / Linux
curl -fsSL https://bun.sh/install | bash
```

### 2.2 安装 Docker（开发用 Postgres、生产用 Compose）

验证：

```bash
bun --version          # ≥ 1
git --version
docker --version && docker compose version
```

### 2.3 获取代码

项目已在 `D:/code/blog/`。如在全新服务器上，则克隆仓库即可——**项目本身是完整的，不需要重新初始化**：

```bash
git clone <repo> blog
cd blog
```

---

## 三、本地开发启动

```bash
# 1. 安装依赖（已在 package.json 中声明，含 sharp 等原生模块）
bun install

# 2. 配置环境变量
cp .env.example .env.local
#   → 编辑 .env.local（见第五节），本地通常默认值即可

# 3. 起本地 PostgreSQL（见第四节）

# 4. 落库（建表）
bun run db:migrate

# 5.（可选，幂等）写入默认 8 项导航 + 关于页面
bun run scripts/seed-nav.ts

# 6. 启动开发服务器
bun run dev            # http://localhost:3000
# 或用 Bun 原生运行：bun run dev:bun
```

**首次访问**会自动跳转 `/setup`，创建管理员账号并初始化站点设置。完成后即可登录 `/admin` 写内容。

> 数据库变更流程：改 `src/lib/db/schema.ts` → `bun run db:generate` 生成迁移 → `bun run db:migrate` 落库。

---

## 四、本地数据库（PostgreSQL）

按 `README.md` 的写法，用 Docker 起一个与 `.env.local` 连接串匹配的 Postgres：

```bash
docker run -d --name blog-postgres-dev \
  -e POSTGRES_USER=blog -e POSTGRES_PASSWORD=blog -e POSTGRES_DB=blog \
  -p 5432:5432 postgres:16-alpine
```

之后重启只需：

```bash
docker start blog-postgres-dev
```

（对应连接串 `postgresql://blog:blog@localhost:5432/blog`。）

---

## 五、环境变量（.env.local）

`.env.example` 为模板，复制为 `.env.local` 后本地通常保持默认即可。关键项如下：

```
DATABASE_URL=postgresql://blog:blog@localhost:5432/blog
SESSION_SECRET=<随机长串>      # 注：代码实际用 crypto.randomBytes 生成 token，未读取此项；但保留以备扩展
APP_URL=http://localhost:3000
UPLOAD_DIR=./public/uploads    # ⚠️ 开发默认是 public/uploads（非 ./data/uploads），可直接静态访问
MAX_UPLOAD_SIZE_MB=5
SETUP_COMPLETED=               # 引导完成后可置 true（双保险）
```

完整可选项（见 `.env.example`）：

- 数据库：`DB_USER` / `DB_NAME`（生产 compose 注入用）
- Redis：`REDIS_URL`（本地留空=不启用缓存）、`REDIS_CACHE_TTL`
- 邮件：`SMTP_HOST` / `SMTP_PORT` / `SMTP_SECURE` / `SMTP_USER` / `SMTP_PASSWORD` / `SMTP_FROM` / `SMTP_FROM_NAME` / `SMTP_NOTIFY_TO`

---

## 六、认证与引导（实际实现）

> 本节描述代码现状，不是要你创建文件。所有逻辑已存在于 `src/`。

### 6.1 认证核心：bcryptjs（非 Bun.password）

`src/lib/auth.ts` 实际实现：

- `hashPassword` → `bcrypt.hash(plain, 10)`（10 轮）
- `verifyPassword` → `bcrypt.compare(plain, hash)`
- `generateToken` → `crypto.randomBytes(32).toString('hex')`
- `createSession` → 写 `sessions` 表 + 设 `session` cookie（httpOnly / 生产 secure / sameSite=lax / 7 天）
- `getCurrentUser` → 按 token + 未过期联表查 `users`
- `requireAdmin` → 非管理员 `redirect('/login')`

依赖为 `bcryptjs`（`@types/bcryptjs` 已装），**不要替换为 `Bun.password`**。

### 6.2 引导判断：`src/lib/setup.ts`

`isSetupRequired()` 实际逻辑：

1. 若 `SETUP_COMPLETED=true` 直接返回 false（环境变量双保险）；
2. 否则查 `users` 表是否有记录，结果做 **5 分钟内存缓存**，避免每请求查库；
3. `/api/setup` 完成后调用 `invalidateSetupCache()` 清缓存。

引导页 `/setup`、登录页 `/login`、`/api/setup`、`/api/auth/login`、`/api/auth/logout` 均已实现。

### 6.3 网络边界守卫：`src/proxy.ts`（不是 middleware.ts）

Next.js 16 用 `proxy.ts` 取代 `middleware.ts`。实际实现非常精简——**只保护 `/admin` 与 `/api/admin`，见到 `session` cookie 即放行，不查库**：

```ts
export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl
  if (pathname.startsWith('/admin') || pathname.startsWith('/api/admin')) {
    const token = req.cookies.get('session')?.value
    if (!token) {
      const url = req.nextUrl.clone()
      url.pathname = '/login'
      url.searchParams.set('redirect', pathname)
      return NextResponse.redirect(url)
    }
  }
  return NextResponse.next()
}

export const config = {
  matcher: ['/admin/:path*', '/api/admin/:path*'],
}
```

> 不存在复杂的「未初始化时全站重定向」守卫。真正的鉴权在各 Server Action / Route Handler 内用 `requireAdmin()` / `getCurrentUser()` 完成；引导判断改由 `(public)/layout.tsx` 在 React 层（`isSetupRequired()` 为真则 `redirect('/setup')`）。

---

## 七、常用脚本（scripts/）

`blog/scripts/` 实际有三个文件：

| 文件 | 作用 |
|---|---|
| `migrate.sh` | 容器内执行迁移的 release command：`bun run db:migrate`（`docker compose exec app bun run scripts/migrate.sh`） |
| `renew-cert.sh` | Let's Encrypt 续期：`certbot renew`（通过 `--profile cert`）+ `nginx -s reload`。建议放进 root 的 crontab 每月跑两次：`0 3 1,15 * * /opt/blog/scripts/renew-cert.sh` |
| `seed-nav.ts` | 幂等种子：写入 8 项默认导航（首页/文章/瞬间/相册/归档/友邻/留言/关于）+ 创建 about 页面。用法 `bun run scripts/seed-nav.ts` |

package.json 中可用的脚本：

| 命令 | 作用 |
|---|---|
| `bun run dev` | 开发服务器（Turbopack） |
| `bun run dev:bun` | 用 Bun 原生运行 dev |
| `bun run build` / `bun run start` | 生产构建 / 启动 |
| `bun run lint` | ESLint |
| `bun run typecheck` | `tsc --noEmit` |
| `bun run db:generate` | 由 schema 生成迁移 |
| `bun run db:migrate` | 执行迁移 |
| `bun run db:push` | 直接 push schema |
| `bun run db:studio` | Drizzle Studio |

---

## 八、代码结构要点（实际文件）

### 8.1 数据访问层 `src/lib/db/queries/`

实际有 **11 个**查询模块（原 v2 文档漏列）：

`posts.ts` · `categories.ts` · `tags.ts` · `albums.ts` · `pages.ts` · `friends.ts` · `guestbook.ts` · `comments.ts` · `moments.ts` · `navItems.ts` · `settings.ts`

入口 `src/lib/db/index.ts`（postgres-js 客户端 + drizzle），schema 在 `src/lib/db/schema.ts`，迁移产物在 `src/lib/db/migrations/`。

### 8.2 内容渲染 `src/lib/render.ts`

用 `marked` + `@shikijs/rehype`（代码高亮）+ `sanitize-html`（XSS 净化）。**不使用 MDX**，文章正文是 Markdown / 富文本 HTML 字符串，后台用 `@wangeditor-next/editor` 编辑。

### 8.3 公开路由（实际）

路由组 `(public)` 下的实际页面（无 diary、无 category 独立路由）：

| 页面 | 路径 |
|---|---|
| 首页 | `(public)/page.tsx` |
| 文章列表 | `(public)/articles/page.tsx` |
| 文章详情 | `(public)/articles/[slug]/page.tsx`（`generateStaticParams` 预生成，最多 1000 篇） |
| 瞬间 | `(public)/moments/page.tsx` |
| 相册列表 | `(public)/gallery/page.tsx` |
| 相册详情 | `(public)/gallery/[id]/page.tsx` |
| 归档 | `(public)/archive/page.tsx` |
| 友邻 | `(public)/friends/page.tsx` |
| 留言本 | `(public)/guestbook/page.tsx` |
| 关于 | `(public)/about/page.tsx` |
| 自定义页面（catch-all） | `(public)/[slug]/page.tsx` |

> 分类查询存在（`queries/categories.ts`），但 **没有独立的 `/category/[slug]` 路由页**。

### 8.4 布局组件（无 lib/theme）

`src/app/(public)/layout.tsx` 实际直接从 `@/components/layout/header` 与 `@/components/layout/footer` 导入，**不存在 `@/lib/theme` 主题解析层**：

```tsx
import { Header } from '@/components/layout/header'
import { Footer } from '@/components/layout/footer'
import { getSiteSettings } from '@/lib/db/queries/settings'
import { getNavItemsResolved } from '@/lib/navigation'
```

主题切换（明暗三态）由自研的 `theme-provider.tsx` + 根 layout 内联防闪烁脚本实现，非独立的主题系统。

### 8.5 后台路由组 `app/admin/`

仪表盘、文章（posts）、相册（gallery）、瞬间（moments）、自定义页面（pages）、分类（categories）、导航（navigation）、友邻（friends）、留言（guestbook）、评论（comments）、设置（settings）。入口布局 `app/admin/layout.tsx` 在 React 层做权限校验。

---

## 九、SEO 实际实现

### 9.1 根 metadata：`src/app/layout.tsx`

`generateMetadata()` 异步读取 `getSiteSettings()`（失败降级），设置 `metadataBase = new URL(APP_URL)`、title template、OG / Twitter。DB 读取失败时降级为默认值，避免整站 metadata 崩溃。

### 9.2 sitemap：`src/app/sitemap.ts`

`export const dynamic = 'force-dynamic'`。base 取 `APP_URL`。生成内容：

- 8 个静态路由（`/`、`/articles`、`/moments`、`/gallery`、`/archive`、`/friends`、`/guestbook`、`/about`）
- 文章动态路由（`getPublishedPosts(1, 5000)`）
- 相册动态路由（`getAlbums(1, 500)`）
- 自定义页面（`getPublishedPages()`，跳过 about 避免重复）

### 9.3 robots：`src/app/robots.ts`

`allow '/'`，`disallow ['/admin', '/api', '/login', '/setup']`，`sitemap` 与 `host` 指向 `APP_URL`。

### 9.4 页面级 metadata

- `articles/[slug]/page.tsx`：`generateMetadata`（title / description / canonical / OG article / Twitter card）+ `generateStaticParams`（预生成最多 1000 篇）+ 注入 **BlogPosting JSON-LD**（这是项目中唯一的结构化数据注入点）。
- `gallery/[id]/page.tsx`、`(public)/[slug]/page.tsx`：各自的 `generateMetadata`。

### 9.5 防 FOUC

`layout.tsx` 在 `<head>` 内联一段同步脚本，hydration 前按 `localStorage['theme']` / 系统偏好给 `<html>` 切 `dark` class。

---

## 十、生产部署（docker compose）

> 以下均对应仓库内 `docker-compose.yml` / `Dockerfile` / `nginx.conf` / `nginx.bootstrap.conf` 的真实内容。

### 10.1 服务拓扑（5 个服务）

| 服务 | 镜像 / 构建 | 关键点 |
|---|---|---|
| **app** | `blog-app:latest`（本仓库构建） | `env_file: .env`；compose 注入 `DATABASE_URL` / `REDIS_URL` / `UPLOAD_DIR=/app/data/uploads`；挂 `uploads` 卷；`depends_on` postgres + redis 均 healthy |
| **postgres** | `postgres:16-alpine` | healthcheck 用 `pg_isready`；卷 `pgdata` |
| **redis** | `redis:7-alpine` | `--save 60 100`（RDB 持久化）；healthcheck `redis-cli ping`；卷 `redisdata` |
| **certbot** | `certbot/certbot` | `profiles: [cert]`，平时不运行，仅签发/续期时触发；挂 `certs` + `certbot-www` |
| **nginx** | `nginx:alpine` | 端口 `80 + 443`；挂 `nginx.conf`、`certs`（ro）、`certbot-www`（ro）、`uploads`（ro） |

卷：`uploads` · `pgdata` · `redisdata` · `certs` · `certbot-www`

### 10.2 Dockerfile（多阶段，关键细节）

**base 阶段（`oven/bun:1`）**：

```dockerfile
COPY package.json bun.lock* ./
RUN bun install --frozen-lockfile
COPY . .

# ⚠️ 构建期 ARG 注入 DATABASE_URL
# next build 会预渲染 ISR 页面 + 执行 generateStaticParams，期间需连库。
# 让构建期指向已迁移的 postgres（查询返回空即可正常完成构建）。
ARG DATABASE_URL
ENV DATABASE_URL=$DATABASE_URL
RUN bun run build
```

构建命令需带 `--network`（接入 compose 网络）与 `--build-arg DATABASE_URL=...`。

**runner 阶段（`oven/bun:1-slim`）**：

```dockerfile
COPY --from=base /app/.next/standalone ./
COPY --from=base /app/.next/static ./.next/static
COPY --from=base /app/public ./public

# ⚠️ sharp 的原生二进制（@img/sharp-*-x64）不在 Next standalone 追踪范围内，
# 必须手动带入，否则上传图片时报 "Could not load the 'sharp' module"
COPY --from=base /app/node_modules/sharp ./node_modules/sharp
COPY --from=base /app/node_modules/@img ./node_modules/@img

# ⚠️ Shiki 语法高亮：grammar/theme 的 JSON 数据文件在 standalone 追踪之外，
# 手动带入，否则代码块高亮会因找不到语言定义而回退为无高亮
COPY --from=base /app/node_modules/shiki ./node_modules/shiki
COPY --from=base /app/node_modules/@shikijs ./node_modules/@shikijs

RUN mkdir -p /app/data/uploads
VOLUME ["/app/data/uploads"]

EXPOSE 3000
CMD ["bun", "run", "server.js"]
```

> 这两处「手动带入原生二进制 / 语法数据」是踩过的坑，**不要省略**。同时 `next.config.ts` 已开 `output: 'standalone'`。

### 10.3 nginx（主域 + 根域 301 + HTTPS）

主域 `www.moecx.com`，根域 `moecx.com` 全部 301 到 www，全程 HTTPS。证书路径对应 certbot 签发的 `/etc/letsencrypt/live/www.moecx.com/`（签发时 `-d www.moecx.com -d moecx.com`，证书名取首个域名）。

- `:80`：服务 `/.well-known/acme-challenge/`（webroot）+ 其余 301 到 `https://www.moecx.com`
- `:443` 根域：仅做 301 → www
- `:443` www 主域：`TLSv1.2 / TLSv1.3`；`client_max_body_size 6m`；`/uploads/` alias 到 `/app/data/uploads/`（`expires 1y; Cache-Control public, immutable`）；`/` `proxy_pass http://app:3000`（带 `X-Real-IP` / `X-Forwarded-For` / `X-Forwarded-Proto` + WS `Upgrade` / `Connection upgrade`）

### 10.4 nginx.bootstrap.conf（首次签发用）

首次申请证书前，nginx 还没有 SSL 证书无法启动 HTTPS。临时用 `nginx.bootstrap.conf`（仅 `:80`、无 ssl）启动 nginx 完成 ACME http-01 验证，签发成功后再切回正式 `nginx.conf` 并 reload。

---

## 十一、上线流程（端到端）

> 综合 `README.md` 与 `scripts/*.sh` 的实际步骤。

### 11.1 服务器准备 + 配置生产 .env

1. 服务器安装 Docker；
2. 克隆代码到服务器（如 `/opt/blog`）；
3. 在仓库根创建生产 `.env`（**不是 `.env.local`**），至少配置：

   ```dotenv
   DB_USER=blog
   DB_PASSWORD=<强密码>            # compose 注入给 postgres 与 app
   DB_NAME=blog
   SESSION_SECRET=<随机长串>
   APP_URL=https://www.你的域名      # ⚠️ 必填，见 11.4
   # 邮件（可选，不配则静默跳过）
   SMTP_HOST=smtp.example.com
   SMTP_PORT=465
   SMTP_SECURE=true
   SMTP_USER=...
   SMTP_PASSWORD=...
   SMTP_FROM=博客 <noreply@example.com>
   ```

   生产 `UPLOAD_DIR` 由 compose 固定注入为 `/app/data/uploads`，无需在 `.env` 设置。

### 11.2 首次签发 HTTPS 证书

```bash
# 1) 临时配置：cp nginx.bootstrap.conf 为 nginx 加载的配置（仅 :80）
# 2) 启动 nginx
# 3) certbot webroot 签发（通过 --profile cert 触发 certbot 容器）
docker compose --profile cert run --rm certbot certonly \
  --webroot -w /var/www/certbot \
  -d www.你的域名 -d 你的域名
# 4) 切回正式 nginx.conf 并 reload nginx
```

### 11.3 构建 + 迁移 + 引导

```bash
# 构建（注意带 --network + --build-arg DATABASE_URL，见 10.2）
docker compose up -d --build

# 首次落库（在容器内跑迁移）
docker compose exec app bun run db:migrate
#   或：docker compose exec app bun run scripts/migrate.sh

# 浏览器访问 https://www.你的域名/  → 自动跳 /setup 完成首次引导
```

### 11.4 ⚠️ APP_URL 必须改成真实域名

`APP_URL` 决定 **canonical、sitemap.xml、robots.txt、Open Graph 分享图、邮件内链接** 的地址。默认 `http://localhost:3000`——**若原样上线，搜索引擎看到的 sitemap / canonical 全是 localhost（等于不被收录），社交分享链接也指向 localhost。**

```dotenv
APP_URL=https://www.你的真实域名
```

（不带末尾斜杠；协议要与 nginx 对外协议一致。）

### 11.5 引导完成后的双保险（可选）

引导完成后，可在生产 `.env` 设 `SETUP_COMPLETED=true` 并重启 app，作为防止引导页被滥用的双保险：

```bash
docker compose restart app
```

---

## 十二、上线后维护

### 12.1 更新部署

```bash
git pull
docker compose up -d --build
docker compose exec app bun run db:migrate   # 有新迁移时
```

### 12.2 证书续期

将 `scripts/renew-cert.sh` 加入 root crontab，每月跑两次（certbot 仅在距过期 <30 天时真正续签）：

```cron
0 3 1,15 * * /opt/blog/scripts/renew-cert.sh >> /var/log/blog-cert-renew.log 2>&1
```

### 12.3 备份

```bash
# 数据库
docker compose exec postgres pg_dump -U blog blog > backup_$(date +%F).sql

# 图片（uploads 卷）
docker run --rm -v blog_uploads:/data -v "$PWD":/backup alpine \
  tar czf /backup/uploads.tar.gz -C /data .
```

### 12.4 日志

```bash
docker compose logs -f app      # 应用日志
docker compose logs -f nginx    # 访问日志
```

### 12.5 收录提交（部署 HTTPS 后做）

1. 确认 `https://你的域名/sitemap.xml` 可访问、内容正确；
2. **Google**：[Search Console](https://search.google.com/search-console) → 添加资源 → 验证 → 提交 sitemap；
3. **Bing**：[Bing Webmaster Tools](https://www.bing.com/webmasters) → 添加站点 → 提交 sitemap；
4. **百度**（国内）：[搜索资源平台](https://ziyuan.baidu.com) → 添加站点 → 验证 → 提交链接；
5. 用 [Rich Results Test](https://search.google.com/test/rich-results) 检查文章 URL 的 BlogPosting 结构化数据；
6. 后续 1–2 周观察索引量增长。

---

## 十三、验收清单

### 功能

- [ ] `bun install` + 配 `.env.local` + 起 Postgres + `bun run db:migrate` 后能 `bun run dev` 起服务
- [ ] 首次访问跳 `/setup`，能设置管理员账号
- [ ] 登录 / 登出正常，密码错误不泄露具体原因
- [ ] 后台文章 / 相册 / 页面 / 分类 / 导航 / 瞬间 CRUD 正常
- [ ] 相册图片上传成功，缩略图生成（依赖 sharp，Docker 镜像需手动带入）
- [ ] 访客能提交留言 / 友邻申请（状态 pending），后台审核通过后前台显示
- [ ] 文章正文 Markdown / 代码高亮 / sanitize 正常（依赖 shiki，Docker 镜像需手动带入）
- [ ] 站点设置更新后全站生效

### 部署

- [ ] 生产 `.env` 已配置（至少 DB_PASSWORD / SESSION_SECRET / APP_URL=真实域名）
- [ ] `docker compose up -d --build` 一键启动 5 服务（app/postgres/redis/certbot/nginx）
- [ ] 构建期 `--build-arg DATABASE_URL` 已正确注入（构建不报错）
- [ ] runner 镜像含 sharp / @img / shiki / @shikijs（上传与高亮不报错）
- [ ] HTTPS 正常，根域 301 到 www，证书有效
- [ ] 持久卷：重启后 uploads / pgdata / redisdata 不丢
- [ ] 证书续期脚本已进 crontab

### SEO 收录

- [ ] `APP_URL` 已改为真实域名（影响 canonical / sitemap / robots / OG / 邮件链接）
- [ ] sitemap.xml 可访问且内容正确（含 8 静态 + 文章 + 相册 + 自定义页）
- [ ] robots.txt 正确（disallow /admin /api /login /setup）
- [ ] 文章详情有 OG 标签 + canonical + BlogPosting JSON-LD
- [ ] 已提交 Google Search Console / Bing Webmaster（国内另提交百度）
- [ ] SSR 源码含完整内容（`curl` 首页能看到文章 HTML，非空壳）

---

*文档版本：v3.0 · 如实反映代码 · 最后更新 2026-06-18*
