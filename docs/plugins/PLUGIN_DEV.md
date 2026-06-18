# 插件开发文档（面向 AI）

> 本文档专为 AI 编码助手编写，目标是让 AI 在阅读后能独立、正确地为本博客开发插件。
>
> 人类开发者也可阅读，但所有表述都为"让 AI 一次写对"优化：契约明确、示例完整、边界清晰。

---

## 0. 给 AI 的速读摘要（先读这段）

你正在为一个 **Next.js 15 (App Router) + React 19 + TypeScript + Drizzle ORM + PostgreSQL + Bun** 的个人博客开发插件。

**插件的本质**：一个导出 `PluginConfig` 对象的 TypeScript 模块（本地目录或 npm 包），通过声明 **Hook 函数** 扩展博客能力。插件在**构建时**被 `plugins.config.ts` 注册并集成到产物中。

**一个插件最少长这样**：

```typescript
// plugins/hello/index.ts
import type { PluginConfig } from '@/lib/plugins/types'

export default {
  name: 'hello',
  version: '1.0.0',
  hooks: {
    onInit: async (ctx) => {
      ctx.logger.log('Hello 插件已启动')
    },
  },
} satisfies PluginConfig
```

**然后注册**：

```typescript
// plugins.config.ts
import hello from './plugins/hello'
export default [hello]
```

**关键约束**（违反会导致插件失效或报错）：
1. `name` 必须 kebab-case，全局唯一
2. Hook 必须是 `async` 函数（即使内部无异步）
3. 改 schema 用 `extendSchema`，不要直接改主 schema 文件
4. 持久化数据用 `ctx.pluginStore`，不要自建表（除非用 extendSchema）
5. 客户端组件必须 `'use client'`，服务端逻辑不能 import 浏览器 API

读完本节你能写 80% 的插件。下面是完整规范，遇到不确定时回来查。

---

## 1. 插件是什么

插件是一段被打包进博客构建产物的扩展代码，通过 Hook 接入博客的生命周期，实现：渲染增强、加导航/区块、加 API 路由、扩展数据、响应事件等。

**加载模型：编译时集成**。插件在构建期被收集、合并到全局 Hook 注册表，最终打包进 `.next/standalone` 产物。改插件需要重新构建部署（不支持运行时热加载）。

> 为什么不用运行时动态加载？因为 SSR + 类型安全 + 缓存失效 + 沙箱隔离在运行时模型下极其复杂且不安全。编译时集成换来的是：完整类型检查、Tree-shaking、无运行时开销。

---

## 2. 插件结构

### 2.1 目录布局

```
plugins/my-plugin/              # 本地插件
├── index.ts                    # 入口，导出 PluginConfig
├── plugin.config.ts            # 元信息（可选，也可直接写在 index.ts）
├── components/                 # 注入的 UI 组件（widget、admin 页面）
│   ├── StatsWidget.tsx
│   └── AdminPage.tsx
├── server/                     # 服务端逻辑（API handler、schema 扩展）
│   ├── routes.ts
│   └── schema.ts
├── types.ts                    # 插件对外类型（可选）
└── README.md                   # 说明文档
```

或作为 npm 包：`@yourorg/blog-plugin-xxx`，入口 `package.json` 的 `main` 指向 `index.ts`。

### 2.2 PluginConfig 类型契约

```typescript
// src/lib/plugins/types.ts（核心类型，AI 必须遵守）
import type { ComponentType } from 'react'
import type { db } from '@/lib/db'

export interface PluginConfig {
  /** 唯一标识，kebab-case，如 'reading-stats' */
  name: string
  /** 语义化版本号，如 '1.0.0' */
  version: string
  /** 展示名（中文可） */
  displayName?: string
  /** 依赖的其他插件名（可选） */
  dependencies?: string[]
  /** 默认配置（用户可在后台覆盖） */
  defaultConfig?: Record<string, unknown>
  /** Hook 声明 */
  hooks?: PluginHooks
}

export interface PluginHooks {
  onInit?: (ctx: HookContext) => Promise<void>
  onBuild?: (ctx: HookContext) => Promise<void>
  extendSchema?: (builder: SchemaBuilder) => SchemaExtension
  registerApiRoutes?: (router: PluginRouter) => void
  registerNavItems?: (ctx: HookContext) => NavItem[]
  registerWidgets?: (ctx: HookContext) => Widget[]
  registerAdminPages?: (ctx: HookContext) => AdminPage[]
  onRenderPost?: (post: Post, ctx: HookContext) => Promise<Post>
  onUserCreated?: (user: User, ctx: HookContext) => Promise<void>
  onGuestbookSubmit?: (message: GuestbookMessage, ctx: HookContext) => Promise<void>
  onPostPublished?: (post: Post, ctx: HookContext) => Promise<void>
}

export interface HookContext {
  db: typeof db                    // Drizzle 客户端
  pluginStore: PluginStore         // 插件 KV 存储
  config: Record<string, unknown>  // 合并后的插件配置
  logger: { log: (...a: any[]) => void; error: (...a: any[]) => void; warn: (...a: any[]) => void }
}
```

---

## 3. Hook 完整参考

### 3.1 生命周期 Hook

#### `onInit(ctx)` — 应用启动时

用途：初始化数据、注册定时任务、校验配置。只执行一次（每个实例启动）。

```typescript
hooks: {
  onInit: async (ctx) => {
    // 确保默认配置存在
    const apiKey = await ctx.pluginStore.get('api-key')
    if (!apiKey) ctx.logger.warn('未配置 api-key，插件功能受限')
  },
}
```

#### `onBuild(ctx)` — 构建期

用途：预生成静态资源、校验环境。在 `next build` 时执行。

```typescript
hooks: {
  onBuild: async (ctx) => {
    // 构建期拉取外部数据缓存到本地
  },
}
```

### 3.2 数据扩展 Hook

#### `extendSchema(builder)` — 扩展数据库结构

用途：给现有表加字段，或新增表。返回的扩展会合并到主 schema 并生成独立迁移。

```typescript
// server/schema.ts
import { pgTable, uuid, text, timestamp } from 'drizzle-orm/pg-core'
import { posts } from '@/lib/db/schema'

// 给 post 表加「阅读进度」字段
export const postReadProgress = pgTable('plugin_reading_progress', {
  postId: uuid('post_id').notNull().references(() => posts.id, { onDelete: 'cascade' }),
  userId: text('user_id').notNull(),
  progress: text('progress').notNull(),    // '0.5' 表示 50%
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
})

// 插件 index.ts
hooks: {
  extendSchema: (builder) => ({
    tables: [postReadProgress],          // 新表
    // extendColumns: [{ table: 'post', columns: { readingTime: integer() } }]  // 给现有表加列（慎用）
  }),
}
```

**约束**：
- 新表名必须以 `plugin_<plugin-name>_` 前缀，避免与核心表冲突
- 给现有表加列是破坏性操作（核心迁移会受影响），**优先用新表 + 外键关联**
- 字段名 snake_case

#### 插件存储（KV）— 轻量持久化

对于配置、缓存、计数等无需结构化查询的数据，用 `ctx.pluginStore`（基于 `plugin_storage` 表）：

```typescript
await ctx.pluginStore.set('my-plugin', 'lastSync', new Date().toISOString())
const last = await ctx.pluginStore.get<string>('my-plugin', 'lastSync')
await ctx.pluginStore.delete('my-plugin', 'lastSync')
const all = await ctx.pluginStore.list('my-plugin')   // 该插件所有 KV
```

### 3.3 路由 Hook

#### `registerApiRoutes(router)` — 注册 API 端点

```typescript
hooks: {
  registerApiRoutes: (router) => {
    // GET /api/plugin/my-plugin/stats
    router.get('/stats', async (req, ctx) => {
      const count = await ctx.db.select()...
      return Response.json({ count })
    })
    // POST /api/plugin/my-plugin/sync
    router.post('/sync', async (req, ctx) => {
      // ...
      return Response.json({ ok: true })
    })
  },
}
```

路由统一前缀 `/api/plugin/<plugin-name>/`。handler 收到 `(req, ctx)`，`ctx` 含 `db`、`pluginStore`、`config`。

**鉴权**：handler 内自行判断（如需管理员）：
```typescript
router.post('/admin-action', async (req, ctx) => {
  const user = await getCurrentUser()
  if (!user) return Response.json({ error: 'UNAUTHORIZED' }, { status: 401 })
  // ...
})
```

### 3.4 UI 注入 Hook

#### `registerNavItems(ctx)` — 加导航菜单项

```typescript
hooks: {
  registerNavItems: () => [
    { label: '统计', href: '/stats', icon: 'bar-chart', order: 50 },
  ],
}
```

返回的项会合并到主导航，按 `order` 排序。

#### `registerWidgets(ctx)` — 加首页/侧边栏区块

```typescript
import StatsWidget from './components/StatsWidget'

hooks: {
  registerWidgets: () => [
    {
      id: 'stats-widget',
      slot: 'home-sidebar',        // 注入位置：home-sidebar / post-bottom / footer-top
      component: StatsWidget,       // React 组件（Server 或 Client）
      order: 10,
      props: { limit: 5 },
    },
  ],
}
```

**可用 slot**：
| slot | 位置 |
|------|------|
| `home-hero-after` | 首页 Hero 之后 |
| `home-sidebar` | 首页侧边栏 |
| `post-bottom` | 日记详情文末 |
| `post-sidebar` | 日记侧边栏 |
| `footer-top` | 页脚上方 |

组件接收 `props` 中声明的属性 + 公共上下文（如当前文章、站点设置）。

#### `registerAdminPages(ctx)` — 加后台管理页

```typescript
import AnalyticsAdmin from './components/AdminPage'

hooks: {
  registerAdminPages: () => [
    {
      slug: 'analytics',            // 访问 /admin/analytics
      title: '统计',
      icon: 'bar-chart',
      component: AnalyticsAdmin,     // Server Component，在 /admin 布局内渲染
      order: 30,
    },
  ],
}
```

### 3.5 内容/事件 Hook

#### `onRenderPost(post, ctx)` — 改写文章渲染

```typescript
hooks: {
  onRenderPost: async (post, ctx) => {
    // 给文末自动追加「相关文章」
    const related = await ctx.db.select()...
    return {
      ...post,
      content: post.content + renderRelatedList(related),
    }
  },
}
```

返回修改后的 `Post`。多个插件按注册顺序链式调用（前一个的输出是后一个的输入）。

#### 事件类 Hook

```typescript
hooks: {
  onUserCreated: async (user, ctx) => {
    // 发欢迎邮件
  },
  onGuestbookSubmit: async (message, ctx) => {
    // 反垃圾检查：命中关键词则标记 rejected
    if (/spam|广告/.test(message.content)) {
      await ctx.db.update(guestbookMessages)
        .set({ status: 'rejected' }).where(eq(guestbookMessages.id, message.id))
    }
  },
  onPostPublished: async (post, ctx) => {
    // 推送到外部索引、提交到搜索引擎
  },
}
```

---

## 4. 完整插件示例：阅读统计

一个真实可用的插件，统计文章阅读量并展示 widget。

```
plugins/reading-stats/
├── index.ts
├── components/
│   └── TopPostsWidget.tsx
└── server/
    └── schema.ts
```

```typescript
// plugins/reading-stats/index.ts
import type { PluginConfig } from '@/lib/plugins/types'
import TopPostsWidget from './components/TopPostsWidget'

export default {
  name: 'reading-stats',
  version: '1.0.0',
  displayName: '阅读统计',
  defaultConfig: { topCount: 5 },
  hooks: {
    // 响应文章访问，记录阅读
    onRenderPost: async (post, ctx) => {
      await ctx.db.update(postsTable)
        .set({ viewCount: sql`${postsTable.viewCount} + 1` })
        .where(eq(postsTable.id, post.id))
      return post
    },
    // 在首页侧边栏展示热门文章
    registerWidgets: (ctx) => [{
      id: 'top-posts',
      slot: 'home-sidebar',
      component: TopPostsWidget,
      order: 20,
      props: { limit: ctx.config.topCount ?? 5 },
    }],
  },
} satisfies PluginConfig
```

```tsx
// plugins/reading-stats/components/TopPostsWidget.tsx
import { db } from '@/lib/db'
import { posts } from '@/lib/db/schema'
import { desc, eq } from 'drizzle-orm'

export default async function TopPostsWidget({ limit }: { limit: number }) {
  const top = await db.select().from(posts)
    .where(eq(posts.status, 'published'))
    .orderBy(desc(posts.viewCount)).limit(limit)
  return (
    <div className="rounded-md border p-4">
      <h3 className="font-serif text-lg">热门文章</h3>
      <ol className="mt-2 space-y-1">
        {top.map((p, i) => (
          <li key={p.id}><a href={`/diary/${p.slug}`}>{i+1}. {p.title}</a></li>
        ))}
      </ol>
    </div>
  )
}
```

---

## 5. 插件配置

插件可在 `defaultConfig` 声明默认配置，用户在后台 `/admin/plugins` 覆盖。运行时通过 `ctx.config` 读取合并后的值。

```typescript
export default {
  name: 'my-plugin',
  defaultConfig: { apiKey: '', threshold: 10 },
  hooks: {
    onInit: async (ctx) => {
      const { apiKey, threshold } = ctx.config as { apiKey: string; threshold: number }
      if (!apiKey) ctx.logger.warn('请配置 apiKey')
    },
  },
}
```

---

## 6. 注册与启用

```typescript
// plugins.config.ts（项目根，构建时读取）
import type { PluginConfig } from '@/lib/plugins/types'
import readingStats from './plugins/reading-stats'
import seoPlus from '@blog/plugin-seo-plus'   // npm 包

export default [
  readingStats,
  seoPlus,
] satisfies PluginConfig[]
```

构建时 `lib/plugins/loader.ts` 会 import 这些插件，收集 hooks，注入到运行时注册表。

---

## 7. 调试方法

### 7.1 日志

所有 `ctx.logger.*` 输出到应用 stdout，`docker compose logs -f app` 可见。

### 7.2 单独测试 hook

```typescript
// 临时在页面里调用
import { pluginRuntime } from '@/lib/plugins/runtime'
const widget = pluginRuntime.getWidgets('home-sidebar')
console.log(widget)
```

### 7.3 数据库

`bun db:studio` 查看 `plugin_storage` 表和插件新建的 `plugin_*` 表数据。

### 7.4 常见错误

| 现象 | 原因 |
|------|------|
| Hook 不执行 | 未在 `plugins.config.ts` 注册；或 name 重复被覆盖 |
| 类型报错 | Hook 签名不符合；`satisfies PluginConfig` 会强制校验 |
| Client Component 报错 | 组件用了浏览器 API 但没加 `'use client'` |
| extendSchema 不生效 | 新表名没用 `plugin_` 前缀；或未重新生成迁移 |
| 路由 404 | 路径不以 `/` 开头；或 plugin name 与前缀不符 |

---

## 8. 发布

本地插件留在 `plugins/` 随项目部署。若作为可复用包发布：

1. `package.json` 设 `name: "@blog/plugin-xxx"`，`main: "index.ts"`
2. 导出 `PluginConfig` 默认对象
3. README 说明配置项与依赖
4. 语义化版本

安装：`bun add @blog/plugin-xxx`，然后在 `plugins.config.ts` import。

---

## 9. AI 开发检查清单

写完插件后逐条核对：

- [ ] `name` 是 kebab-case 且全局唯一
- [ ] 所有 hook 是 async 函数
- [ ] 新表名 `plugin_<name>_` 前缀
- [ ] 持久化优先用 `ctx.pluginStore`，非必要不 extendSchema
- [ ] 客户端组件有 `'use client'`
- [ ] API handler 内做了鉴权（如需）
- [ ] `satisfies PluginConfig` 类型检查通过
- [ ] 已在 `plugins.config.ts` 注册
- [ ] README 写了配置项说明

---

*文档版本：v1.0 · 面向 AI · 最后更新 2026-06-15*
