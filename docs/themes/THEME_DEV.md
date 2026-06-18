# 主题开发文档（面向 AI）

> 本文档专为 AI 编码助手编写，目标是让 AI 在阅读后能独立、正确地为本博客开发自定义主题。
>
> 主题 = **设计 Token 取值** + **布局模板**。换主题 = 换外观（色/字/间距）和布局骨架，**不改业务逻辑和数据结构**。

---

## 0. 给 AI 的速读摘要（先读这段）

你正在为一个 **Next.js 15 + React 19 + Tailwind CSS v4 + TypeScript** 的博客开发主题。

**主题的本质**：`themes/<name>/` 目录，提供 `tokens.css`（CSS 变量）+ `layouts/*.tsx`（布局组件）。组件代码引用固定名字的 CSS 变量（如 `bg-surface`），主题决定这些变量的取值。

**一个最小主题长这样**：

```
themes/minimal/
├── theme.config.ts
└── tokens.css
```

```typescript
// themes/minimal/theme.config.ts
export default {
  name: 'minimal',
  displayName: '极简',
  extends: 'inkstone',       // 继承默认主题，只改 token
  tokens: './tokens.css',
}
```

```css
/* themes/minimal/tokens.css */
@layer base {
  :root {
    --primary: 0 80% 50%;           /* 改成红色主色 */
    --background: 0 0% 100%;
    --foreground: 0 0% 10%;
  }
}
```

**启用**：
```typescript
// themes.config.ts
import minimal from './themes/minimal/theme.config'
export const currentTheme = 'minimal'
export const resolvedTheme = minimal
```

**关键约束**（违反会导致样式错乱或组件崩溃）：
1. `tokens.css` 必须实现**全部** Token 变量（见第 2 节契约），缺一个组件就显示异常
2. 布局组件必须接收**契约规定的 Props**，签名不能变
3. 只能覆盖契约列出的布局，不能新增未约定的布局文件
4. Token 变量名固定，**不能改名字**，只能改取值
5. 暗色模式变量放 `.dark` 选择器下

读完本节你能做"换皮"主题。完整布局覆盖见第 4 节。

---

## 1. 主题是什么

主题决定博客的**视觉外观**和**布局结构**，与业务数据无关。博客内置默认主题 `inkstone`（砚台），其设计规范见 [前端设计文档](../frontend/FRONTEND.md)。

主题系统采用**编译时集成**：当前主题在构建期解析，token 注入到全局 CSS，布局组件被引用。

**主题能做**：
- 改配色、字体、圆角、间距、动效（改 token 取值）
- 改页面布局骨架（覆盖 layout 组件）
- 覆盖单个组件的实现

**主题不能做**：
- 改业务逻辑（用插件）
- 改数据结构
- 新增路由页面（用插件或页面管理）

---

## 2. Token 契约（必须实现）

主题的 `tokens.css` 必须提供下列**全部** CSS 变量（HSL 三值空格分隔格式，便于 Tailwind 透明度运算）。变量名是**契约**，不可改名。

### 2.1 色彩 Token

| 变量 | 用途 | inkstone 取值（light）参考 |
|------|------|------|
| `--background` | 页面底色 | `60 9% 98%` |
| `--surface` | 卡片/面板 | `0 0% 100%` |
| `--surface-hover` | hover 态 | `80 7% 95%` |
| `--border` | 1px 分隔线 | `50 8% 88%` |
| `--border-strong` | 强边框 | `47 8% 78%` |
| `--foreground` | 正文 | `210 8% 14%` |
| `--muted` | 次要文字 | `215 6% 38%` |
| `--subtle` | 弱文字/占位 | `210 6% 56%` |
| `--primary` | 主色 | `182 56% 28%` |
| `--primary-foreground` | 主色上文字 | `0 0% 100%` |
| `--primary-tint` | 主色浅底 | `176 22% 92%` |
| `--accent` | 辅助强调 | `22 51% 45%` |
| `--accent-tint` | 辅助浅底 | `28 44% 93%` |
| `--success` | 成功 | `147 46% 33%` |
| `--warning` | 警告 | `38 72% 42%` |
| `--error` | 错误 | `0 51% 46%` |
| `--info` | 信息 | `209 49% 44%` |

### 2.2 字体 Token

| 变量 | 用途 |
|------|------|
| `--font-serif` | 标题字体（CSS font-family 栈） |
| `--font-sans` | 正文字体 |
| `--font-mono` | 等宽字体 |

### 2.3 圆角 Token

| 变量 | 用途 |
|------|------|
| `--radius-xs` | `2px` 量级 |
| `--radius-sm` | `4px` |
| `--radius-md` | `8px` |
| `--radius-lg` | `12px` |
| `--radius-xl` | `18px` |

### 2.4 容器与动效 Token

| 变量 | 用途 |
|------|------|
| `--container-prose` | 文章宽度 `720px` |
| `--container-content` | 列表宽度 `1080px` |
| `--container-wide` | 宽容器 `1280px` |
| `--ease-out-soft` | 缓动 `cubic-bezier(0.22, 1, 0.36, 1)` |
| `--ease-in-out-soft` | 缓动 `cubic-bezier(0.65, 0, 0.35, 1)` |

### 2.5 完整 tokens.css 模板

```css
/* themes/my-theme/tokens.css */
@layer base {
  :root {
    /* 色彩 */
    --background: 60 9% 98%;
    --surface: 0 0% 100%;
    --surface-hover: 80 7% 95%;
    --border: 50 8% 88%;
    --border-strong: 47 8% 78%;
    --foreground: 210 8% 14%;
    --muted: 215 6% 38%;
    --subtle: 210 6% 56%;
    --primary: 182 56% 28%;
    --primary-foreground: 0 0% 100%;
    --primary-tint: 176 22% 92%;
    --accent: 22 51% 45%;
    --accent-tint: 28 44% 93%;
    --success: 147 46% 33%;
    --warning: 38 72% 42%;
    --error: 0 51% 46%;
    --info: 209 49% 44%;

    /* 字体 */
    --font-serif: "Noto Serif SC", Georgia, serif;
    --font-sans: "Noto Sans SC", system-ui, sans-serif;
    --font-mono: "JetBrains Mono", ui-monospace, monospace;

    /* 圆角 */
    --radius-xs: 2px;
    --radius-sm: 4px;
    --radius-md: 8px;
    --radius-lg: 12px;
    --radius-xl: 18px;

    /* 容器 */
    --container-prose: 720px;
    --container-content: 1080px;
    --container-wide: 1280px;

    /* 动效 */
    --ease-out-soft: cubic-bezier(0.22, 1, 0.36, 1);
    --ease-in-out-soft: cubic-bezier(0.65, 0, 0.35, 1);
  }

  .dark {
    /* 暗色模式覆盖（变量名相同，取值不同） */
    --background: 207 11% 9%;
    --surface: 209 12% 12%;
    --surface-hover: 205 14% 17%;
    --border: 206 9% 20%;
    --border-strong: 206 9% 27%;
    --foreground: 47 13% 89%;
    --muted: 210 8% 64%;
    --subtle: 209 7% 45%;
    --primary: 179 30% 51%;
    --primary-foreground: 189 78% 8%;
    --primary-tint: 177 43% 13%;
    --accent: 22 56% 59%;
    --accent-tint: 25 42% 12%;
    --success: 138 42% 64%;
    --warning: 40 70% 55%;
    --error: 0 67% 64%;
    --info: 210 60% 65%;
  }
}
```

### 2.6 与 Tailwind v4 的衔接

这些变量在 `globals.css` 的 `@theme inline` 中映射为 Tailwind 颜色：

```css
@theme inline {
  --color-background: hsl(var(--background));
  --color-primary: hsl(var(--primary));
  /* ... 其余同理 */
}
```

组件用 `bg-primary text-foreground`，主题改变量值即变外观。

---

## 3. 主题目录结构

```
themes/my-theme/
├── theme.config.ts          # 元信息
├── tokens.css               # Token（必须）
├── layouts/                 # 布局覆盖（可选，缺则用默认）
│   ├── Header.tsx
│   ├── Footer.tsx
│   ├── PostLayout.tsx
│   ├── PostListLayout.tsx
│   ├── GalleryLayout.tsx
│   └── ArchiveLayout.tsx
└── components/              # 组件覆盖（可选）
    └── PostCard.tsx
```

### theme.config.ts

```typescript
export interface ThemeConfig {
  name: string                 // kebab-case 唯一
  displayName?: string
  version: string
  author?: string
  extends?: string             // 父主题名（继承机制）
  tokens: string               // tokens.css 路径
  layouts?: string[]           // 覆盖的布局列表（相对 layouts/）
  components?: string[]        // 覆盖的组件列表
}

export default {
  name: 'my-theme',
  displayName: '我的主题',
  version: '1.0.0',
  author: 'you',
  tokens: './tokens.css',
} satisfies ThemeConfig
```

---

## 4. 布局模板契约（可选覆盖）

覆盖布局时，组件**必须**接收下列 Props，否则业务层调用报错。每个布局文件默认导出一个 React 组件。

### 4.1 Header

```tsx
// themes/my-theme/layouts/Header.tsx
interface HeaderProps {
  navItems: NavItem[]        // 导航项 { label, href, icon? }
  currentPath: string        // 当前路径，用于高亮
  settings: SiteSettings     // 站点设置（站名等）
}
export default function Header({ navItems, currentPath, settings }: HeaderProps) {
  return <header>{/* 自定义结构 */}</header>
}
```

### 4.2 Footer

```tsx
interface FooterProps {
  settings: SiteSettings
  friends: Friend[]          // 友邻（可选展示）
}
```

### 4.3 PostLayout（日记详情骨架）

```tsx
interface PostLayoutProps {
  post: Post                 // 文章数据（含 title/content/meta）
  children: React.ReactNode  // 文章正文（已渲染的 MDX）
  toc?: TocItem[]            // 目录
}
```

### 4.4 PostListLayout（列表骨架）

```tsx
interface PostListLayoutProps {
  posts: PostSummary[]
  pagination: Pagination
  title?: string             // 如分类页标题
}
```

### 4.5 GalleryLayout（相册详情骨架）

```tsx
interface GalleryLayoutProps {
  album: Album
  photos: Photo[]
}
```

### 4.6 ArchiveLayout（归档骨架）

```tsx
interface ArchiveLayoutProps {
  archive: ArchiveGroup[]    // [{ year, months: [...] }]
}
```

> 覆盖时自由设计内部结构，但 props 类型必须匹配。可用 `satisfies` 或显式类型约束保证。

---

## 5. 组件级覆盖

主题可在 `components/` 放同名组件，覆盖默认实现。当前可覆盖：

| 组件 | 文件 | Props |
|------|------|-------|
| `PostCard` | `components/PostCard.tsx` | `{ post: PostSummary }` |
| `MessageCard` | `components/MessageCard.tsx` | `{ message: GuestbookMessage }` |
| `FriendCard` | `components/FriendCard.tsx` | `{ friend: Friend }` |

主题引擎解析组件时优先查 `themes/<current>/components/`，找不到再 fallback 默认。

---

## 6. 主题继承

声明 `extends` 可继承父主题，只覆盖差异部分：

```typescript
// themes/dark-ink/theme.config.ts
import inkstone from '../inkstone/theme.config'
export default {
  ...inkstone,
  name: 'dark-ink',
  displayName: '墨夜',
  extends: 'inkstone',
  tokens: './tokens.css',          // 只覆盖 token（改为深色）
  // layouts/components 不写 → 全部继承 inkstone
} satisfies ThemeConfig
```

适合做"子主题"：基于现有主题微调配色/字体，而不重写布局。

---

## 7. 完整主题示例：杂志风

一个换皮 + 换列表布局的主题。

```
themes/magazine/
├── theme.config.ts
├── tokens.css
└── layouts/
    └── PostListLayout.tsx    # 列表改成双栏
```

```typescript
// themes/magazine/theme.config.ts
export default {
  name: 'magazine',
  displayName: '杂志风',
  version: '1.0.0',
  tokens: './tokens.css',
  layouts: ['PostListLayout'],
} satisfies ThemeConfig
```

```css
/* themes/magazine/tokens.css —— 暖色调 */
@layer base {
  :root {
    --background: 40 30% 97%;
    --surface: 40 25% 99%;
    --primary: 12 70% 40%;
    --font-serif: "Source Han Serif SC", "Songti SC", serif;
    /* ... 其余 token 补全 */
  }
}
```

```tsx
// themes/magazine/layouts/PostListLayout.tsx —— 双栏列表
import type { PostListLayoutProps } from '@/lib/theme/contracts'

export default function PostListLayout({ posts, pagination, title }: PostListLayoutProps) {
  return (
    <div>
      {title && <h1 className="font-serif text-4xl">{title}</h1>}
      <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-2">
        {posts.map(p => (
          <article key={p.id} className="border-l-2 border-primary pl-4">
            <h2 className="font-serif text-2xl">{p.title}</h2>
            <p className="mt-2 text-muted">{p.excerpt}</p>
          </article>
        ))}
      </div>
      <Pagination {...pagination} />
    </div>
  )
}
```

---

## 8. 字体加载

主题推荐字体通过 `next/font/google` 在根布局加载（避免 FOIT）。如改字体，在 `app/layout.tsx` 调整引入：

```tsx
import { Noto_Serif_SC, Noto_Sans_SC } from 'next/font/google'
const serif = Noto_Serif_SC({ subsets: ['latin'], weight: ['600'], variable: '--font-serif', display: 'swap' })
// 注入 className={serif.variable}
```

token 里的 `--font-serif` 会引用该变量。自定义字体（非 Google）放到 `public/fonts/` 用 `@font-face`。

---

## 9. 启用与调试

```typescript
// themes.config.ts
import magazine from './themes/magazine/theme.config'
export const currentTheme = 'magazine'
export const resolvedTheme = magazine
```

```bash
bun dev      # 改 token 实时热更新；改布局需刷新
```

调试：
- Token 缺失：组件显示为默认浏览器样式（黑色文字白底）→ 检查 tokens.css 是否漏变量
- 布局报错：Props 不匹配 → 核对第 4 节契约
- 字体不生效：检查 `next/font` 引入 + variable 名一致

---

## 10. AI 开发检查清单

- [ ] `tokens.css` 实现了第 2 节**全部**变量（色彩/字体/圆角/容器/动效）
- [ ] 暗色模式变量放在 `.dark` 选择器下
- [ ] 覆盖的布局组件 Props 签名与第 4 节契约一致
- [ ] 覆盖的组件 Props 签名与第 5 节一致
- [ ] 变量名未改动（只改取值）
- [ ] `theme.config.ts` 用 `satisfies ThemeConfig`
- [ ] 已在 `themes.config.ts` 设为 currentTheme
- [ ] 颜色对比度达标（正文 ≥ 4.5:1）
- [ ] 响应式：移动端布局正常

---

*文档版本：v1.0 · 面向 AI · 最后更新 2026-06-15*
