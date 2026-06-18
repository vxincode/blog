# 博客项目文档 v2

可扩展的个人博客全栈应用的设计与开发文档集。

> v2 重大更新：运行时改 **Bun**、自托管 **Docker Compose**、认证改**用户名/密码 + 引导初始化**、新增**插件系统**与**主题系统**、**SEO 收录强化**。

## 文档索引

### 核心文档（5 份）

| 文档 | 路径 | 内容 |
|------|------|------|
| 📐 **设计与架构** | [architecture/ARCHITECTURE.md](./architecture/ARCHITECTURE.md) | 系统架构、分层、数据模型、认证授权、引导初始化、**插件/主题系统架构**、SEO、安全、Docker 部署 |
| 💻 **开发文档** | [development/DEVELOPMENT.md](./development/DEVELOPMENT.md) | **Bun** 环境、目录结构（含 plugins/themes）、代码规范、Git、数据库流程 |
| 🔌 **API 文档** | [api/API.md](./api/API.md) | 引导初始化接口、用户名密码认证、各模块接口、**插件 Hook API**、错误码 |
| 🎨 **前端设计** | [frontend/FRONTEND.md](./frontend/FRONTEND.md) | 默认主题 inkstone 设计语言、色彩/字体/间距/组件/布局/动效、可访问性、**主题覆盖机制** |
| 📋 **步骤文档** | [guide/STEPS.md](./guide/STEPS.md) | 十阶段：初始化→数据库→**认证+引导**→数据层→页面→后台→上传→**SEO收录**→**Docker部署**→维护 |

### 扩展开发文档（2 份，面向 AI）

| 文档 | 路径 | 内容 |
|------|------|------|
| 🧩 **插件开发** | [plugins/PLUGIN_DEV.md](./plugins/PLUGIN_DEV.md) | 插件结构、完整 Hook API、数据扩展、UI 注入、API 路由、示例、调试、发布 |
| 🖌️ **主题开发** | [themes/THEME_DEV.md](./themes/THEME_DEV.md) | Token 契约、布局模板契约、组件覆盖、继承、字体、示例、启用调试 |

## 技术栈

| 层 | 技术 |
|----|------|
| 运行时 / 包管理 | **Bun** |
| 框架 | Next.js 15 (App Router) + React 19 |
| 语言 | TypeScript 5 |
| 样式 | Tailwind CSS v4 + shadcn/ui |
| ORM | Drizzle ORM |
| 数据库 | PostgreSQL 16 |
| 认证 | 用户名/密码（bcrypt via Bun.password） |
| 内容 | MDX |
| 部署 | **Docker Compose**（app + postgres + nginx） |

## 核心特性

- **首页 / 日记 / 相册 / 归档 / 分类 / 页面 / 关于我 / 友邻 / 留言本** 全功能
- **引导初始化**：首次访问设置管理员账号
- **插件系统**：编译时集成，通过 Hook 扩展
- **主题系统**：Token + 布局，换皮换布局不动数据
- **SEO 强化**：SSR + JSON-LD + sitemap + 收录提交

## 阅读建议

- **了解整体** → [架构文档](./architecture/ARCHITECTURE.md)
- **动手搭建** → [步骤文档](./guide/STEPS.md)
- **查接口** → [API 文档](./api/API.md)
- **做 UI** → [前端设计](./frontend/FRONTEND.md)
- **写插件** → [插件开发文档](./plugins/PLUGIN_DEV.md)
- **做主题** → [主题开发文档](./themes/THEME_DEV.md)
- **配环境写代码** → [开发文档](./development/DEVELOPMENT.md)
