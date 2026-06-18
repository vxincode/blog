# 博客项目文档 v3

`blog/` 是一套基于 Next.js + React + Drizzle + PostgreSQL 的个人博客全栈应用。本文档集（v3）如实反映 `blog/` 目录下的当前代码实现，不包含任何规划中但尚未落地的功能。

> v3 修订要点：移除原 v2 索引中不存在的「插件系统」「主题系统」相关文档（`plugins/`、`themes/` 目录已删除），技术栈、核心特性、部署方案全部对齐实际代码。

## 文档索引

### 核心文档（5 份）

| 文档 | 路径 | 内容 |
|------|------|------|
| 📐 **设计与架构** | [architecture/ARCHITECTURE.md](./architecture/ARCHITECTURE.md) | 系统架构、分层、数据模型、认证授权、引导初始化、SEO、安全、Docker 部署 |
| 💻 **开发文档** | [development/DEVELOPMENT.md](./development/DEVELOPMENT.md) | Bun 环境、目录结构、代码规范、Git 协作、数据库迁移流程 |
| 🔌 **API 文档** | [api/API.md](./api/API.md) | 引导初始化接口、用户名/密码认证、各业务模块接口、错误码 |
| 🎨 **前端设计** | [frontend/FRONTEND.md](./frontend/FRONTEND.md) | 默认界面设计语言、色彩/字体/间距/组件/布局/动效、可访问性 |
| 📋 **步骤文档** | [guide/STEPS.md](./guide/STEPS.md) | 运行与部署指南：环境准备 → 本地开发 → 数据库 → 认证引导 → SEO → Docker 部署 → 维护 |

### 商业化设想（1 份，非现状）

| 文档 | 路径 | 内容 |
|------|------|------|
| 💡 **SaaS 方案（设想）** | [business/SAAS_PLAN_A.md](./business/SAAS_PLAN_A.md) | 把博客改造为多租户 SaaS 托管平台的**未来设想 / 路线图**，属于 brainstorm 性质，**不代表当前实现** |

## 技术栈

| 层 | 技术 |
|----|------|
| 运行时 / 包管理 | Bun |
| 框架 | Next.js 16.2.9（App Router）+ React 19.2.4 |
| 语言 | TypeScript 5 |
| 样式 | Tailwind CSS v4 + shadcn/ui |
| ORM | Drizzle ORM |
| 数据库 | PostgreSQL 16 |
| 缓存 | Redis（ioredis，可选，未配置则降级直连 DB） |
| 认证 | 用户名/密码 + bcryptjs（自实现，无第三方 OAuth） |
| 内容渲染 | marked + Shiki（@shikijs/rehype）语法高亮 + sanitize-html 消毒 |
| 邮件 | Nodemailer |
| 部署 | Docker Compose（app + postgres + redis + nginx + certbot） |

> 说明：当前代码中**不存在**插件系统、主题系统（v2 规划曾提及，未实现）。

## 核心特性

- **内容模块**：文章（articles）、瞬间（moments）、相册（gallery）、自定义页面、归档/分类
- **互动模块**：留言、嵌套评论、友邻（友情链接）
- **站点配置**：自定义导航、站点设置、邮件通知
- **引导初始化**：首次访问设置管理员账号
- **SEO 强化**：ISR 增量静态再生 + sitemap + JSON-LD 结构化数据
- **部署**：一键 Docker Compose，含 Nginx 反向代理与 Certbot 自动证书

## 阅读建议

- **了解整体** → [架构文档](./architecture/ARCHITECTURE.md)
- **运行与部署** → [步骤文档](./guide/STEPS.md)
- **查接口** → [API 文档](./api/API.md)
- **做 UI** → [前端设计](./frontend/FRONTEND.md)
- **配环境写代码** → [开发文档](./development/DEVELOPMENT.md)
- **看未来设想** → [SaaS 方案](./business/SAAS_PLAN_A.md)（非现状）

---

*文档版本：v3.0 · 最后更新 2026-06-18*
