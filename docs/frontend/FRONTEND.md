# 个人博客 · 前端实现说明

> 技术栈：Next.js 16 (App Router) + React 19 + TypeScript + Tailwind CSS v4 + shadcn/ui（基于 @base-ui/react）+ Lucide Icons
>
> 本文档如实描述本博客**当前前端的实际实现**：配色、字体、组件库、布局组件、明暗切换，并附上可保留的通用前端规范作为后续指引。
>
> **重要说明（v3 关键纠偏）**：本博客**当前没有主题系统**。配色直接采用 **shadcn/ui 原生 neutral 默认值（OKLCH 色彩空间，纯中性黑白灰）**，字体使用**系统字体栈**。早期文档中关于「墨青 / 古铜 inkstone 主题」「18 色 HEX 调色板」「next/font/google 加载 Noto Serif SC」「主题覆盖机制」等内容均与代码不符，已全部移除。本文只描述代码里真实存在的内容。

---

## 目录

1. 当前实现总览（配色 / 字体 / 主题切换）
2. 色彩系统（shadcn neutral · OKLCH）
3. 字体与排版 Typography
4. 容器宽度与栅格
5. 组件库（shadcn/ui）
6. 布局组件
7. 富文本编辑器与正文增强
8. 动效与交互
9. 可访问性 Accessibility 规范（指引）
10. 响应式断点与移动端策略（指引）
11. 已知差异与后续可优化项

---

## 1. 当前实现总览

### 1.1 实际采用的设计基调

- **配色**：shadcn/ui 原生 **neutral** 配色，**纯中性黑白灰**，无墨青、无古铜、无品牌强调色。`--primary` 在亮色下是近黑 `oklch(0.205 0 0)`，暗色下是近白 `oklch(0.922 0 0)`。
- **字体**：**系统字体栈**，不托管任何 webfont。理由见 `layout.tsx` 顶部注释：CJK 字体（Noto Sans/Serif SC）若经 `next/font/google` 自托管会被切成约 200 个 unicode-range 分片（约 8MB），首屏多出 1MB+ 与数十个请求，拖慢加载。
- **明暗模式**：浅色 / 深色 / 跟随系统三态，`localStorage` 持久化（key 为 `theme`），`layout.tsx` 内联脚本在 hydration 前同步设置 `<html>.dark` 以防 FOUC。
- **主题系统**：**不存在**。仓库内无 `themes/` 目录、无 `lib/theme/`、无 `themes.config.*`、无 Token 契约、无布局模板覆盖机制。所有颜色变量直接写死在 `src/app/globals.css`。

> 设计意图备注：若未来希望引入品牌色或换肤能力，应先建立真正的 Token 层与主题解析机制；在此之前，任何关于「主题」的描述都属于规划，而非现状。

### 1.2 globals.css 的导入与基础设置

```css
@import "tailwindcss";
@import "tw-animate-css";
@import "shadcn/tailwind.css";
@plugin "@tailwindcss/typography";

@custom-variant dark (&:is(.dark *));
```

- `@custom-variant dark (&:is(.dark *))`：shadcn 标准暗色实现，靠给 `<html>` 加 `.dark` class 切换。
- `@tailwindcss/typography`：提供 `prose` 排版能力（文章正文用）。
- `tw-animate-css`：提供 `animate-in fade-in` 等入场动画工具类（灯箱等用到）。

---

## 2. 色彩系统（shadcn neutral · OKLCH）

### 2.1 Token 清单（实际存在）

全部为 shadcn/ui 标准 token，**无自定义语义色**（无 success / warning / info；无 primary-tint / surface-hover / subtle 等扩展 token）。色彩空间为 **OKLCH**。

**Light（`:root`）**

| Token | 取值 | 说明 |
|---|---|---|
| `--background` | `oklch(1 0 0)` | 纯白页面底 |
| `--foreground` | `oklch(0.145 0 0)` | 近黑正文 |
| `--card` / `--card-foreground` | `oklch(1 0 0)` / `oklch(0.145 0 0)` | 卡片表面 |
| `--popover` / `--popover-foreground` | `oklch(1 0 0)` / `oklch(0.145 0 0)` | 弹层 |
| `--primary` / `--primary-foreground` | `oklch(0.205 0 0)` / `oklch(0.985 0 0)` | 主色（近黑）/ 主色上文字（近白） |
| `--secondary` / `--secondary-foreground` | `oklch(0.97 0 0)` / `oklch(0.205 0 0)` | 次级表面 |
| `--muted` / `--muted-foreground` | `oklch(0.97 0 0)` / `oklch(0.556 0 0)` | 弱化表面 / 次要文字 |
| `--accent` / `--accent-foreground` | `oklch(0.97 0 0)` / `oklch(0.205 0 0)` | hover / 强调底 |
| `--destructive` / `--destructive-foreground` | `oklch(0.577 0.245 27.325)` / `oklch(0.985 0 0)` | 危险 / 删除 |
| `--border` | `oklch(0.922 0 0)` | 边框 |
| `--input` | `oklch(0.922 0 0)` | 输入框边 |
| `--ring` | `oklch(0.708 0 0)` | 聚焦环 |
| `--chart-1..5` | 多彩 OKLCH | 图表配色（shadcn 默认） |
| `--sidebar*` | 同上系列 | 侧边栏专用 token（shadcn 默认） |

**Dark（`.dark`）**：背景 `oklch(0.145 0 0)`、前景 `oklch(0.985 0 0)`、card `oklch(0.205 0 0)`、primary `oklch(0.922 0 0)`、border `oklch(1 0 0 / 10%)`、input `oklch(1 0 0 / 15%)`，其余同理为 shadcn 默认暗色取值。

### 2.2 圆角

```css
--radius: 0.625rem;          /* 10px 基准 */
--radius-xs: calc(var(--radius) - 4px);  /* 6px */
--radius-sm: calc(var(--radius) - 2px);  /* 8px */
--radius-md: var(--radius);              /* 10px */
--radius-lg: calc(var(--radius) + 2px);  /* 12px */
--radius-xl: calc(var(--radius) + 4px);  /* 14px */
```

### 2.3 唯一的「非中性」色彩：代码块

代码块高亮采用 **Shiki + Dracula 主题**，背景固定深色 `#282a36`（在明暗两种模式下都显示同一套鲜艳深色主题）。token 颜色由 Shiki 内联 `style` 直接给出（粉 `#ff79c6` / 绿 `#50fa7b` / 青 `#8be9fd` / 紫 `#bd93f9` / 黄 `#f1fa8c`）。这是全站目前唯一脱离 neutral 调色板的色彩区域，且为第三方主题固定值，非自定义 token。

> 设计意图备注：若要统一视觉，可考虑把代码块也接入主题 token，但需接受 Dracula 等高对比语法高亮本身就需要独立配色的事实。

---

## 3. 字体与排版 Typography

### 3.1 系统字体栈（实际定义）

```css
@theme inline {
  --font-sans: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC",
    "Hiragino Sans GB", "Microsoft YaHei", "Helvetica Neue", Helvetica, Arial,
    "Noto Sans SC", sans-serif;
  --font-serif: ui-serif, "Songti SC", "STSong", "Source Han Serif SC",
    "Noto Serif SC", Georgia, serif;
  --font-mono: ui-monospace, "SF Mono", "Menlo", "Consolas", "JetBrains Mono",
    monospace;
  --font-heading: var(--font-serif);
}
```

| 角色 | 变量 | 栈 | 实际用途 |
|---|---|---|---|
| 正文 / UI | `--font-sans` | Apple/Segoe/PingFang/雅黑/Noto Sans SC… | 段落、导航、按钮、正文 |
| 标题 / 品牌 | `--font-serif` / `--font-heading` | ui-serif/Songti/STSong/思源宋体/Noto Serif SC | 文章标题、品牌名、后台标题 |
| 等宽 | `--font-mono` | SF Mono/Menlo/Consolas/JetBrains Mono | 代码、日期、年份、数字 |

> 说明：本机若安装了 PingFang / 微软雅黑 / Noto 等字体则自动启用，否则回退系统默认。**没有**任何通过 `next/font/google` 加载 Noto Serif SC / Source Serif 4 的代码——早期文档 3.1 的相关代码片段是虚构的。

### 3.2 中文排版优化（globals.css 实际存在）

```css
.prose-cn {
  max-width: 68ch;
  line-height: 1.75;
  letter-spacing: 0.02em;
}
```

### 3.3 排版规范（指引，部分已落地）

- 正文行高 `1.75`（`.prose-cn` 已实现）。
- 正文最大行宽 `68ch`（已实现）。
- 标题使用衬线字（`font-serif`，header 品牌名与后台标题已采用）。
- 日期 / 年份使用等宽字（footer 年份 `font-mono` 已采用）。
- 后续可补充：中英文混排自动间距（`text-autospace`）、标点悬挂（`hanging-punctuation`）等增强。

---

## 4. 容器宽度与栅格

### 4.1 实际容器变量

```css
/* 前台无侧边栏，统一收窄到舒适阅读宽度 */
--container-prose: 680px;
--container-content: 760px;
--container-wide: 960px;
```

> 与早期文档（720 / 1080 / 1280）不同，实际值更窄，强调阅读舒适度。

### 4.2 动效缓动

```css
--ease-out-soft: cubic-bezier(0.22, 1, 0.36, 1);
--ease-in-out-soft: cubic-bezier(0.65, 0, 0.35, 1);
```

### 4.3 使用方式

布局组件普遍用 `mx-auto max-w-[var(--container-content)] px-4 sm:px-6 lg:px-8`（见 header / footer）。前台为单栏阅读式布局，无多栏栅格；后台为「侧边栏 + 内容区」两栏。

---

## 5. 组件库（shadcn/ui）

### 5.1 已安装的 shadcn/ui 组件（共 15 个，位于 `src/components/ui/`）

`avatar`、`badge`、`button`、`card`、`dialog`、`dropdown-menu`、`input`、`label`、`select`、`separator`、`sonner`、`table`、`tabs`、`textarea`、`tooltip`。

> 底层原语为 **`@base-ui/react`**（见 `package.json`），并非 Radix UI——这是 shadcn 较新版本的选择。早期文档写「+ Radix UI」不准确。

### 5.2 其他依赖（与前端相关）

- `lucide-react`：图标库（header / footer / sidebar / theme-toggle 等全站图标）。
- `sonner`：toast（layout 内 `<Toaster richColors position="top-center" />`）。
- `class-variance-authority` + `clsx` + `tailwind-merge`：组件 variant 与类名合并（`cn` 工具）。
- `@wangeditor-next/editor`：后台富文本编辑器。
- `shiki` / `@shikijs/rehype`：代码块语法高亮（Dracula）。
- `next-themes`：已在 `package.json` 中声明，但**当前并未使用**——明暗切换由自研的 `theme-provider.tsx` 实现（见 6.4）。保留依赖可视为后续可切换的备选方案。

---

## 6. 布局组件

### 6.1 Header（`src/components/layout/header.tsx`）

- `sticky top-0 z-50`，`border-b border-border bg-card/80 backdrop-blur-md`（半透明卡片底 + 模糊）。
- 高度 `h-16`，容器 `max-w-[var(--container-content)]`。
- 左侧品牌：有 `logoUrl` 时渲染 `<img>`（带 lint disable 注释），否则用 `font-serif` 渲染站点名 + `text-primary` 小圆点 `·`。
- 桌面导航（`md:flex`）：活跃态 `text-foreground` + 底部 2px `bg-primary` 下划线；非活跃 `text-muted-foreground hover:text-foreground`。
- 右侧：`ThemeToggle` + 移动端文字菜单按钮（`md:hidden`，文字「菜单」，非汉堡图标）。
- 移动端菜单：下拉式 `absolute` 浮层，**点击外部关闭**（`mousedown` 监听 + ref contains），**点 Link 关闭**（`onClick={closeMenu}`）。活跃项 `bg-accent`。

### 6.2 Footer（`src/components/layout/footer.tsx`）

- `mt-auto border-t border-border`，三栏 `sm:grid-cols-3`：
  - 左：版权，年份 `font-mono text-muted-foreground` + 站点文案。
  - 中：友链前 3 个（`target="_blank" rel="noopener noreferrer"`）。
  - 右：回到顶部按钮（`ArrowUp` 图标，`window.scrollTo({ behavior: 'smooth' })`）。

### 6.3 AdminSidebar（`src/components/layout/admin-sidebar.tsx`）

- 固定左侧 `w-56`（224px），桌面 `md:sticky md:translate-x-0`，移动端抽屉（`-translate-x-full` 隐藏 + 遮罩 `bg-black/30` + 顶部菜单按钮）。
- 顶部标题 `font-serif`「管理后台」+ 关闭按钮（移动端）。
- 导航分三组：**内容**（仪表盘 / 文章 / 瞬间 / 相册 / 页面 / 导航）、**互动**（评论 / 留言 / 友邻）、**系统**（设置）。
- 活跃态：`bg-primary/10 text-primary`；非活跃：`text-muted-foreground hover:bg-muted hover:text-foreground`。
- 底部退出登录（表单 POST `/api/auth/logout`）。

### 6.4 主题切换（`theme-provider.tsx` + `theme-toggle.tsx`）

- 三态：`'light' | 'dark' | 'system'`，`localStorage` key 为 `'theme'`。
- `ThemeProvider`：lazy initializer 从 localStorage 同步读初值（避免两阶段渲染闪烁）；副作用 effect 负责写 `<html>.classList.toggle('dark', ...)`，并在 `system` 模式下订阅 `matchMedia('(prefers-color-scheme: dark)')` 变化。
- **FOUC 防护**：真正首屏防闪烁由 `layout.tsx` 注入的内联 `<script>` 负责（hydration 前同步执行）；Provider 只负责交互后更新。
- `ThemeToggle`：单一按钮，按当前态切换图标（`Sun` / `Moon`），用 `suppressHydrationWarning` 容忍 SSR/客户端图标差异；`aria-label` 与 `title` 反映当前主题。
- 暗色过渡：globals.css 中 `html.dark, html.dark body, html.dark *` 统一 `transition: background-color 0.2s, border-color 0.2s`。

> 说明：`next-themes` 虽在依赖中，但当前明暗逻辑完全由上述自研 Provider 实现，未引用 next-themes。

---

## 7. 富文本编辑器与正文增强

### 7.1 RichTextEditor（`src/components/editor/RichTextEditor.tsx`，含 Lazy 版本）

- 基于 **`@wangeditor-next/editor`**，**仅后台使用**。
- 仅浏览器运行（依赖 DOM），通过 `useEffect` 动态 `import('@wangeditor-next/editor-for-react')` 加载，避免 SSR 报错；`RichTextEditorLazy.tsx` 提供懒加载封装。
- 通过 `<input type="hidden">` 把 HTML 提交到表单，沿用 Server Action 链路。
- 图片上传走 `/api/upload`，返回 url 插入编辑器。
- globals.css 中有 `.w-e-text-container` 系列样式覆盖（字号、标题层级、引用、代码、表格等），使其贴近站点排版。

### 7.2 ArticleLightbox（`src/components/article-lightbox.tsx`）

正文客户端增强，处理 sanitize-html + Shiki 产出的原始 HTML（`dangerouslySetInnerHTML`）：

1. **图片灯箱**：点正文 `<img>` 全屏放大（`fixed inset-0 bg-black/90 backdrop-blur-sm`），ESC / 遮罩点击 / 关闭按钮关闭，打开时锁滚动。`.lightbox-scope img { cursor: zoom-in }` 提示可点击。
2. **代码块增强**：把每个 `<pre>` 包进 `<figure class="code-block">`，注入头部（macOS 三圆点装饰 + 语言标签 + 复制按钮）。行号由 CSS counter 基于 Shiki 输出的 `<span class="line">` 生成，无需 JS。

### 7.3 FlashToast（`src/components/flash-toast.tsx`）

读取一次性 flash cookie（重定向后到达目标页时消费），解析 `{ type, message }` 后通过 sonner 弹 `toast.success` / `toast.error`，并立即清除 cookie 防重复。

---

## 8. 动效与交互

### 8.1 实际存在的动效

| 场景 | 实现 | 时长 / 缓动 |
|---|---|---|
| 滚动揭示 | `.reveal`（opacity 0→1 + translateY 12px→0），JS 设 `data-visible` | 400ms `ease-out-soft` |
| 主题切换 | `html.dark *` 背景/边框 transition | 200ms ease |
| 灯箱入场 | `animate-in fade-in`（tw-animate-css） | 默认 |
| 侧边栏抽屉 | `transition-transform` | 200ms |
| 导航 / 按钮 hover | `transition-colors` | 200ms |

### 8.2 reduced-motion 支持（已实现）

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
  .reveal { opacity: 1; transform: none; }
}
```

> 设计意图备注：当前 hover 交互以颜色 / 位移为主，未使用 `scale-105` 类廉价放大动效，符合克制风格。

---

## 9. 可访问性 Accessibility 规范（指引）

以下为合理的前端原则，部分已落地，部分作为后续指引：

- **语义化**：使用 `<header><nav><main><article><aside><footer>`，标题层级严格递进（header / footer / sidebar 已采用语义标签）。
- **颜色对比度**：正文 ≥ 7:1（AAA），次级 ≥ 4.5:1（AA），交互 ≥ 3:1。当前 neutral 配色天然满足正文高对比。
- **不靠颜色传达信息**：错误态加图标 + 文字；禁用态加 `aria-disabled`。
- **焦点可见**：交互元素提供 `focus-visible:ring-2 ring-ring/40`（theme-toggle、footer 回顶、header 菜单按钮已实现）。禁止裸 `outline: none`。
- **键盘可达**：弹层（dialog / dropdown / 灯箱）应支持 Esc 关闭与焦点管理（灯箱已实现 Esc 关闭 + 锁滚动）。
- **图片**：必有 `alt`；装饰图 `alt=""`。
- **表单**：每个 input 关联 `<label>`，错误用 `aria-describedby` + `role="alert"`。
- **跳转链接**：建议首元素提供「跳到主内容」（`sr-only`，聚焦可见）——当前未实现，列为后续优化。
- **动效**：尊重 `prefers-reduced-motion`（已实现）。
- **语言**：`<html lang="zh-CN">`（layout.tsx 已设置）。

---

## 10. 响应式断点与移动端策略（指引）

### 10.1 断点（Tailwind 默认）

| 断点 | 宽度 | 目标设备 |
|---|---|---|
| 默认 | `<640px` | 手机竖屏 |
| `sm` | `≥640px` | 手机横 / 小平板竖 |
| `md` | `≥768px` | 平板竖（header 桌面导航 / sidebar 固定在此起生效） |
| `lg` | `≥1024px` | 平板横 / 小笔记本 |
| `xl` | `≥1280px` | 桌面 |
| `2xl` | `≥1536px` | 大屏桌面 |

### 10.2 移动端策略（部分已落地）

- **导航**：`md` 以下隐藏桌面导航，显示文字「菜单」下拉（header 已实现）；后台侧边栏变抽屉（admin-sidebar 已实现）。
- **栅格**：前台单栏；footer 三栏在 `sm` 以下降为纵向堆叠（已实现）。
- **字号**：建议 Hero / 大标题用响应式（如 `text-3xl md:text-5xl`）。
- **触控目标**：建议最小 `44×44px`（theme-toggle `size-9` 约 36px，略低于建议值，可优化）。
- **图片**：建议使用 `next/image` 自动 srcset + 懒加载（见第 11 节已知差异）。
- **安全区**：底部固定按钮建议 `pb-[env(safe-area-inset-bottom)]`。

---

## 11. 已知差异与后续可优化项

诚实记录现状与可改进点，供后续迭代参考：

1. **`<img>` 的使用**：header 品牌图、灯箱大图等多处使用原生 `<img>`（带 `eslint-disable @next/next/no-img-element`）。建议逐步迁移到 `next/image` 以获得自动优化、srcset 与懒加载。
2. **`next-themes` 依赖未启用**：`package.json` 声明了 `next-themes`，但实际使用自研 `ThemeProvider`。可二选一：移除依赖，或迁移到 next-themes 以减少自维护代码。
3. **无主题系统**：若未来需要换肤 / 品牌色，需从零建立 Token 层与主题解析机制。当前所有颜色为 shadcn 默认值，写死在 globals.css。
4. **触控目标偏小**：部分图标按钮（如 theme-toggle `size-9`）略小于 44px 建议。
5. **跳转链接缺失**：未实现「跳到主内容」无障碍跳转链接。
6. **语义色 token 缺失**：无 success / warning / info 语义色，目前仅靠 `destructive` 与 sonner 自带 `richColors` 表达状态。

---

*文档版本：v3.0 · 如实反映代码 · 最后更新 2026-06-18*
