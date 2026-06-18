# 陈昕博客

基于 Next.js 16（App Router / Turbopack）+ Drizzle ORM + PostgreSQL 的个人博客。
文章、瞬间、相册、自定义页面、留言、评论、友邻；内置邮件通知；前台服务端渲染 + ISR，首屏快、对搜索引擎友好。

技术栈：Next.js 16 · React 19 · Drizzle · PostgreSQL · Tailwind v4 · shadcn/ui。

---

## 本地开发

### 1. 准备数据库（Postgres）

用 Docker 起一个 Postgres（匹配 `.env.local` 里的连接串）：

```bash
docker run -d --name blog-postgres-dev \
  -e POSTGRES_USER=blog -e POSTGRES_PASSWORD=blog -e POSTGRES_DB=blog \
  -p 5432:5432 postgres:16-alpine
```

之后重启只需 `docker start blog-postgres-dev`。

### 2. 配置环境变量

复制 `.env.example` 为 `.env.local`，本地开发通常保持默认即可：

```bash
cp .env.example .env.local
```

`.env.local` 关键项：

```
DATABASE_URL=postgresql://blog:blog@localhost:5432/blog
SESSION_SECRET=<随机长串>      # 本地可随意，生产必改
APP_URL=http://localhost:3000   # 本地用 localhost；⚠️ 生产必改成真实域名（见下）
```

### 3. 安装依赖 + 初始化

```bash
bun install
bun run db:migrate          # 建表
bun run scripts/seed-nav.ts  # 写入默认导航 + 关于页面（幂等，可选）
bun run dev                  # http://localhost:3000
```

首次访问会跳转到 `/setup`，创建管理员账号并初始化站点设置。之后即可登录 `/admin` 写内容。

> 数据库变更：改 `src/lib/db/schema.ts` 后用 `bun run db:generate` 生成迁移、`bun run db:migrate` 落库。

---

## 生产部署（docker compose）

仓库自带 `docker-compose.yml`（app + postgres + nginx）。步骤：

1. 配置 `.env`（生产用，不是 `.env.local`），**至少**：

   ```dotenv
   DB_PASSWORD=<强密码>            # compose 注入给 postgres 与 app
   SESSION_SECRET=<随机长串>
   APP_URL=https://你的域名         # ⚠️ 必填，见下方红色提醒
   # 邮件（可选，不配则不发通知）
   SMTP_HOST=smtp.example.com
   SMTP_PORT=465
   SMTP_SECURE=true
   SMTP_USER=...
   SMTP_PASSWORD=...
   SMTP_FROM=博客 <noreply@example.com>
   ```

2. 启动：

   ```bash
   docker compose up -d --build
   ```

3. 进入容器跑迁移 + 引导（首次）：

   ```bash
   docker compose exec app bun run db:migrate
   # 然后浏览器访问站点 / 完成首次引导
   ```

---

## ⚠️ 上线必做：把 APP_URL 改成真实域名

`APP_URL` 决定了 **canonical、sitemap.xml、robots.txt、Open Graph 分享图、邮件里的链接** 这些地址。
默认值是 `http://localhost:3000`——**如果原样上线，搜索引擎看到的 sitemap / canonical 全是 localhost，等于不被收录；社交分享的链接也指向 localhost。**

👉 上线前务必在生产的 `.env` 里设置：

```dotenv
APP_URL=https://你的真实域名
```

（不带末尾斜杠；协议要与 nginx 的实际对外协议一致。）

---

## 邮件通知（内置）

配好 `SMTP_*` 环境变量后，以下场景自动发邮件（未配置则全部静默跳过，不影响业务）：

- 新评论 → 通知博主（博主自己的评论不发给自己）
- 评论被审核通过 → 通知被回复的评论者（若有邮箱）
- 新留言 / 新友邻申请 → 通知博主

通知接收邮箱优先级：`SMTP_NOTIFY_TO` > 站点设置里的 `socialLinks.email`。

---

## 常用脚本

| 命令 | 作用 |
|---|---|
| `bun run dev` | 启动开发服务器（Turbopack） |
| `bun run build` / `bun run start` | 生产构建 / 启动 |
| `bun run typecheck` | TypeScript 类型检查 |
| `bun run db:generate` | 由 schema 生成迁移文件 |
| `bun run db:migrate` | 执行迁移 |
| `bun run db:studio` | Drizzle Studio 看库 |
| `bun run scripts/seed-nav.ts` | 写入默认导航 + 关于页面 |
