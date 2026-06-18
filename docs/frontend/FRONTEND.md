# 个人博客 · 前端设计与样式文档

> 技术栈：Next.js 15 (App Router) + React 19 + TypeScript + Tailwind CSS v4 + shadcn/ui + Radix UI + Lucide Icons
>
> 本文档定义本博客前端的**设计 Token 契约**、色彩、字体、间距、组件、布局、动效与可访问性规范。
>
> **v2 关键变更**：本博客支持**主题系统**。下方所有 Token（色彩/字体/间距/圆角/动效）和布局模板由**主题**提供，本文档描述的是**默认主题 `inkstone`（砚台）**。任何自定义主题必须实现相同的 Token 契约（变量名固定，取值可变），并可选覆盖布局模板。主题开发完整指南见 [主题开发文档](../themes/THEME_DEV.md)。

---

## 目录

1. 设计理念与设计语言（默认主题 inkstone）
2. 色彩系统 Color System（Token 契约）
3. 字体与排版 Typography
4. 间距与栅格 Spacing & Layout
5. 组件设计规范
6. 页面布局设计（布局模板契约）
7. 动效与交互
8. 可访问性 Accessibility 规范
9. 响应式断点与移动端策略
10. 主题覆盖机制（如何换皮/换布局）

---

## 1. 设计理念与设计语言

### 1.1 设计关键词（inkstone 默认主题）

本博客**默认主题**采用 **「砚台 / Inkstone」** 设计方向，核心关键词：

- **克制（Restrained）** —— 大量留白，色彩低饱和，不靠装饰堆砌，靠节奏与层级说话。
- **温润（Warm-cool balanced）** —— 偏冷的中性灰底 + 一抹偏暖的墨青强调色，像砚台蘸水后泛起的光泽，既不冰也不甜。
- **编辑感（Editorial）** —— 借鉴书籍与杂志的版心、栏宽、首行缩进与栏间线，让长文阅读有「翻页」的节奏感。
- **触感（Tactile）** —— 通过极轻的投影、1px 的描边、纸张般的微噪点纹理，赋予屏幕一种「可触摸」的物质感。
- **手作印记（Handcrafted）** —— 标题使用带有书写笔意的衬线字，正文使用通透的无衬线字，关键数字与日期使用等宽字体，形成三种「笔触」。

### 1.2 避免的「AI 味」陷阱清单

| ❌ 避免 | 原因 | ✅ 本项目做法 |
|---|---|---|
| 暖米色背景 + 衬线字 + 焦糖棕强调 | 几乎所有 AI 生成的「优雅博客」默认皮 | 冷调中性灰 + 墨青强调 + 双字族对比 |
| 近黑底 + 荧光绿 / 电光蓝 | 「极客博客」刻板印象，刺眼且廉价 | 深色模式用带蓝灰倾向的近黑 + 低饱和青 |
| 报纸版式（密集栏 + 全大写 + 粗横线） | 「杂志风」模板化 | 单栏为主，仅归档/相册用多栏，配克制分隔线 |
| 居中 Hero + 渐变标题 + emoji 图标 | landing page 通病 | 左对齐编辑式标题，无渐变文字，线性图标 |
| `rounded-2xl` 全场大圆角 + 毛玻璃 | 「现代 SaaS」默认外观 | 圆角分级，仅特定容器用半透明 |
| 紫色→粉色渐变、indigo/violet 主色 | Tailwind 默认色 + AI 偏爱 | 墨青单一主色 |
| 卡片 hover 全靠 `scale-105` | 廉价动效 | hover 改用边框/背景色与细微位移 |

### 1.3 整体视觉调性

整体如一方「砚台」：**底色沉静、边缘清晰、墨色为骨、水光为饰**。

- **明色主题**：背景为带极淡冷灰倾向的近白（非纯白），正文为深石板色（非纯黑），强调色为沉稳的墨青。
- **暗色主题**：背景为带蓝灰倾向的炭黑，正文为柔和的月白灰，强调色提亮一档。
- 全站统一一条 1px 的「栏间线」用作分隔（颜色 = 前景色 8% 透明度），不用粗线条、不用阴影分割。
- 图像统一覆盖一层 2% 的噪点纹理（SVG feTurbulence，opacity 极低），消除「数字塑料感」。

---

## 2. 色彩系统 Color System

### 2.1 完整调色板

| 角色 | 名称 | Light HEX | Dark HEX | 用途 |
|---|---|---|---|---|
| 主色 | Inkstone / 墨青 | `#1F6F6B` | `#5EA8A4` | 链接、主按钮、活跃态、品牌 |
| 主色-前景 | 主色上的文字 | `#FFFFFF` | `#04201F` | 主按钮文字 |
| 主色-浅 | Inkstone Tint | `#E6F0EF` | `#12302E` | 主色背景容器、hover 底 |
| 辅助色 | Bronze / 古铜 | `#A8643C` | `#D08A5C` | 次级强调、日期、计数标记 |
| 辅助色-浅 | Bronze Tint | `#F4EAE2` | `#2A1C13` | 次级标签底 |
| 中性-背景 | Canvas | `#FAFAF8` | `#13171A` | 页面底色 |
| 中性-表面 | Surface | `#FFFFFF` | `#1B2024` | 卡片、面板 |
| 中性-表面悬浮 | Surface Hover | `#F4F5F2` | `#232A2F` | hover 态 |
| 中性-边框 | Border | `#E3E2DC` | `#2C3338` | 1px 分隔线、描边 |
| 中性-边框强 | Border Strong | `#C9C7BF` | `#3D464C` | 输入框聚焦前、表格线 |
| 中性-文字主 | Foreground | `#1F2326` | `#E8E6E0` | 正文 |
| 中性-文字次 | Muted | `#5C6168` | `#9AA1A8` | 次要文字、说明 |
| 中性-文字弱 | Subtle | `#8B9097` | `#6C747B` | 占位、时间戳、禁用 |
| 语义-成功 | Success | `#2E7D5B` | `#5BB888` | 提交成功、在线 |
| 语义-警告 | Warning | `#B7791F` | `#E0A83A` | 草稿、待确认 |
| 语义-错误 | Error | `#B23B3B` | `#E06565` | 校验失败、删除 |
| 语义-信息 | Info | `#3A6EA5` | `#6BA3DD` | 提示 |

### 2.2 明暗双主题映射（HSL CSS 变量）

```css
/* globals.css */
@layer base {
  :root {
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
  }

  .dark {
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

### 2.3 Tailwind v4 `@theme` 定义

```css
@import "tailwindcss";

@theme inline {
  --color-background: hsl(var(--background));
  --color-surface: hsl(var(--surface));
  --color-surface-hover: hsl(var(--surface-hover));
  --color-border: hsl(var(--border));
  --color-border-strong: hsl(var(--border-strong));
  --color-foreground: hsl(var(--foreground));
  --color-muted: hsl(var(--muted));
  --color-subtle: hsl(var(--subtle));

  --color-primary: hsl(var(--primary));
  --color-primary-foreground: hsl(var(--primary-foreground));
  --color-primary-tint: hsl(var(--primary-tint));

  --color-accent: hsl(var(--accent));
  --color-accent-tint: hsl(var(--accent-tint));

  --color-success: hsl(var(--success));
  --color-warning: hsl(var(--warning));
  --color-error: hsl(var(--error));
  --color-info: hsl(var(--info));

  --font-serif: "Noto Serif SC", "Source Serif 4", Georgia, serif;
  --font-sans: "Noto Sans SC", "Inter", system-ui, sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, monospace;

  --radius-xs: 2px;
  --radius-sm: 4px;
  --radius-md: 8px;
  --radius-lg: 12px;
  --radius-xl: 18px;

  --ease-out-soft: cubic-bezier(0.22, 1, 0.36, 1);
  --ease-in-out-soft: cubic-bezier(0.65, 0, 0.35, 1);
}
```

使用示例：`bg-surface text-foreground border-border rounded-md hover:bg-surface-hover`。

---

## 3. 字体与排版 Typography

### 3.1 字体选择

| 角色 | 字体 | 来源 | 用途 |
|---|---|---|---|
| 标题（衬线） | **Noto Serif SC** + **Source Serif 4** | Google Fonts | H1–H4、文章标题、品牌名 |
| 正文（无衬线） | **Noto Sans SC** + **Inter** | Google Fonts | 段落、UI、导航、按钮 |
| 等宽 | **JetBrains Mono** | Google Fonts | 代码块、日期、数字统计 |

加载策略：通过 `next/font/google` 引入，开启 `display: swap`，中文子集化避免首屏阻塞。

```tsx
import { Noto_Serif_SC, Noto_Sans_SC, JetBrains_Mono, Inter, Source_Serif_4 } from "next/font/google";

const notoSerifSC = Noto_Serif_SC({ subsets: ["latin"], weight: ["600"], variable: "--font-serif-sc", display: "swap" });
const notoSansSC = Noto_Sans_SC({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-sans-sc", display: "swap" });
```

### 3.2 字号阶梯（1rem = 16px，模数 1.250）

| Token | rem | px | 行高 | 用途 |
|---|---|---|---|---|
| `text-xs` | 0.75rem | 12px | 1.5 | 标签辅助、版权 |
| `text-sm` | 0.875rem | 14px | 1.6 | 次要正文、表单提示 |
| `text-base` | 1rem | 16px | 1.75 | 正文段落 |
| `text-lg` | 1.125rem | 18px | 1.7 | 卡片标题、引文 |
| `text-xl` | 1.25rem | 20px | 1.6 | 区块小标题 H4 |
| `text-2xl` | 1.5rem | 24px | 1.5 | H3 |
| `text-3xl` | 1.875rem | 30px | 1.4 | H2 |
| `text-4xl` | 2.25rem | 36px | 1.3 | H1 |
| `text-5xl` | 3rem | 48px | 1.2 | 首页主视觉标题 |

### 3.3 行高、字间距、段落间距

- **正文行高**：中文 `1.75`；西文 `1.6`。
- **标题行高**：`1.2 ~ 1.4`，随字号增大而收紧。
- **字间距**：中文正文/标题 `0.02em`；西文标题 `-0.01em ~ -0.02em`；全大写小标签 `0.08em`。
- **段落间距**：`margin-block-end: 1em`。
- **首行缩进**：长文正文可选 `text-indent: 2em`；列表/引用不缩进。
- **最大行宽**：正文 `max-width: 68ch`（中文约 34 字/行）。

### 3.4 中文排版注意事项

- **标点挤压**：`text-spacing-trim: trim-start` 或 `hanging-punctuation: first last`，让标点悬挂保持版心齐整。
- **中英文混排间距**：`text-autospace: ideograph-alpha ideograph-numeric` 自动插入 1/4 em 间隙；降级在 Markdown 渲染期对中英边界插细空格。
- **避免断行错位**：`overflow-wrap: break-word; word-break: break-word;`。
- **引号**：中文使用直角引号「」『』，编辑期约定。
- **数字与日期**：一律 `font-mono`。

```css
@layer base {
  .prose-cn {
    max-width: 68ch;
    line-height: 1.75;
    letter-spacing: 0.02em;
    text-autospace: ideograph-alpha ideograph-numeric;
    hanging-punctuation: first;
  }
  .prose-cn p { margin-block-end: 1em; }
  .prose-cn h2 { font-family: var(--font-serif); font-size: 1.6rem; margin: 2em 0 0.8em; letter-spacing: -0.01em; }
  .prose-cn h3 { font-family: var(--font-serif); font-size: 1.25rem; margin: 1.6em 0 0.6em; }
}
```

---

## 4. 间距与栅格 Spacing & Layout

### 4.1 间距阶梯（4px 基准）

| Token | rem | px | 典型用途 |
|---|---|---|---|
| `space-1` | 0.25rem | 4px | 图标与文字间距 |
| `space-2` | 0.5rem | 8px | 紧凑内边距、badge |
| `space-3` | 0.75rem | 12px | 输入框内边距 |
| `space-4` | 1rem | 16px | 默认内边距、卡片间距 |
| `space-6` | 1.5rem | 24px | 区块内边距 |
| `space-8` | 2rem | 32px | 区块间距 |
| `space-12` | 3rem | 48px | 大区块间距 |
| `space-16` | 4rem | 64px | 章节间距 |
| `space-24` | 6rem | 96px | 首页主区块间距 |

### 4.2 容器宽度与栅格

- `--container-prose: 720px`：文章正文、关于页。
- `--container-content: 1080px`：列表页、相册、归档。
- `--container-wide: 1280px`：首页 Hero、后台。
- 左右内边距：移动 `16px`、平板 `24px`、桌面 `32px`。
- 12 列栅格，列间距桌面 `24px` / 移动 `16px`。

```css
@theme inline {
  --container-prose: 720px;
  --container-content: 1080px;
  --container-wide: 1280px;
}
```

```tsx
<div className="mx-auto w-full max-w-[--container-content] px-4 sm:px-6 lg:px-8">
  <div className="grid grid-cols-12 gap-4 sm:gap-6">
    <main className="col-span-12 lg:col-span-8">{/* 文章 */}</main>
    <aside className="col-span-12 lg:col-span-4">{/* TOC */}</aside>
  </div>
</div>
```

---

## 5. 组件设计规范

### 5.0 通用规范

- **圆角分级**：输入框/按钮/Badge `4px`；卡片/面板 `8px`；大型容器/相册缩略图 `12px`；头像/灯箱关闭按钮 `9999px`。
- **阴影**：极轻。`shadow-sm: 0 1px 2px rgba(0,0,0,0.04)`；`shadow-md: 0 4px 16px rgba(0,0,0,0.06)`。暗色模式用更深的边框 + `brightness` 替代阴影。
- **边框**：默认 `1px solid var(--color-border)`；聚焦 `border-strong` + `ring-2 ring-primary/30`。
- **过渡**：统一 `transition duration-200 ease-[--ease-out-soft]`；不用 `scale` 放大，hover 用颜色 + `translate-y-[-1px]`。

### 5.1 导航栏 Header

固定顶部，高度 `64px`，`bg-surface/80 backdrop-blur-md`，滚动时变实。左品牌名（衬线 + 墨青小圆点 logo），中/右导航项（当前项 2px 墨青下划线），最右主题切换 + 登录。移动端折叠为汉堡抽屉。

```tsx
<header className="sticky top-0 z-50 h-16 border-b border-border bg-surface/80 backdrop-blur-md">
  <nav className="mx-auto flex h-full max-w-[--container-content] items-center justify-between px-4 sm:px-6 lg:px-8">
    <a href="/" className="font-serif text-lg font-semibold">砚<span className="text-primary">·</span>台</a>
    <ul className="hidden items-center gap-1 md:flex">
      {navItems.map(item => (
        <li key={item.href}>
          <a href={item.href}
             className={cn("relative px-3 py-2 text-sm transition-colors",
               isActive ? "text-foreground" : "text-muted hover:text-foreground")}>
            {item.label}
            {isActive && <span className="absolute inset-x-3 -bottom-[1px] h-0.5 rounded-full bg-primary" />}
          </a>
        </li>
      ))}
    </ul>
    <div className="flex items-center gap-2">
      <ThemeToggle /><LoginButton /><MobileMenuButton className="md:hidden" />
    </div>
  </nav>
</header>
```

### 5.2 页脚 Footer

极简三栏：左版权（等宽字年份）、中友链前 3、右回到顶部。顶部 1px 分隔线，内边距 `space-12`。不放社交图标轰炸，最多 2 个外链。

### 5.3 文章卡片 PostCard

顶部日期（等宽、古铜、`text-xs`）→ 标题（衬线 `text-xl`，hover 变墨青）→ 摘要（`line-clamp-2`）→ 标签 + 阅读时长。左侧 2px「书脊线」，hover 由灰变墨青。无阴影，仅 `border` + `hover:border-strong` + `-translate-y-px`。

```tsx
<article className="group relative border border-border rounded-md p-5 transition-all duration-200 hover:-translate-y-px hover:border-border-strong">
  <span className="absolute inset-y-5 left-0 w-0.5 rounded-full bg-border transition-colors group-hover:bg-primary" />
  <time className="ml-2 font-mono text-xs text-accent">2026.06.12</time>
  <h3 className="mt-2 font-serif text-xl font-semibold leading-snug">
    <a href={`/diary/${slug}`} className="transition-colors hover:text-primary">{title}</a>
  </h3>
  <p className="mt-2 line-clamp-2 text-sm text-muted">{excerpt}</p>
  <footer className="mt-4 flex items-center justify-between text-xs text-subtle">
    <div className="flex gap-1.5">{tags.map(t => <Badge key={t}>{t}</Badge>)}</div>
    <span>{readingTime} min</span>
  </footer>
</article>
```

### 5.4 相册网格 GalleryGrid

桌面 3 列、平板 2 列、移动 1 列，CSS Grid `auto-rows` + `row-span` 实现参差布局（部分图跨 2 行）。缩略图 `aspect-[4/3]` `rounded-lg`，hover 覆盖 `primary/10` + 标题从底部滑入。点击进灯箱。

```tsx
<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
  {photos.map((p, i) => (
    <button key={p.id} onClick={() => openLightbox(i)}
      className={cn("group relative overflow-hidden rounded-lg border border-border", p.tall && "row-span-2")}>
      <img src={p.thumb} alt={p.title}
           className="aspect-[4/3] h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
      <div className="absolute inset-0 flex items-end bg-gradient-to-t from-black/50 to-transparent p-4 opacity-0 transition-opacity group-hover:opacity-100">
        <span className="text-sm text-white">{p.title}</span>
      </div>
    </button>
  ))}
</div>
```

### 5.5 留言卡片 MessageCard

左侧生成式字母头像（圆形，`primary-tint` 底）。主体：昵称（粗）+ 等宽时间戳 → 正文 → 可选博主回复（缩进 + 左侧 2px 墨青线 + 「博主回复」小标签）。`bg-surface` + `border`，无阴影。

### 5.6 按钮 Button

| Variant | 样式 | 用途 |
|---|---|---|
| `primary` | `bg-primary text-primary-foreground` hover `brightness-110` | 发布、登录 |
| `secondary` | `bg-surface border-border-strong` hover `bg-surface-hover` | 取消 |
| `ghost` | 透明 hover `bg-surface-hover` | 工具栏、图标按钮 |
| `danger` | `bg-error text-white` | 删除 |

```tsx
<button className={cn(
  "inline-flex items-center gap-2 rounded-sm px-4 py-2 text-sm font-medium",
  "transition-colors duration-200 ease-[--ease-out-soft]",
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
  variant === "primary" && "bg-primary text-primary-foreground hover:brightness-110",
  variant === "secondary" && "border border-border-strong bg-surface hover:bg-surface-hover",
  variant === "ghost" && "hover:bg-surface-hover",
  variant === "danger" && "bg-error text-white hover:brightness-110",
)}>{children}</button>
```

### 5.7 表单输入 Input

高 `40px`，`rounded-sm`，`border-border`，`px-3`。聚焦 `border-primary` + `ring-2 ring-primary/20`，不用默认蓝 outline。标签上方 `text-sm text-muted`，错误 `text-error text-xs`。Textarea 最小 `120px`，自动撑高。

### 5.8 分页器 Pagination

数字按钮圆形 `32px`，当前页 `bg-primary text-primary-foreground`，其余 `hover:bg-surface-hover`。首尾用 Lucide `ChevronLeft/Right`，禁用 `opacity-40 pointer-events-none`。

### 5.9 标签 Badge

`text-xs` + `px-2 py-0.5` + `rounded-sm`。默认 `bg-primary-tint text-primary`；分类用古铜 tint `bg-accent-tint text-accent`。刻意用直角微圆，不用药丸形。

### 5.10 后台侧边栏 Sidebar

固定左侧 `240px`，`bg-surface` + 右 1px 边框。导航分组：内容（日记/相册/页面）、互动（留言/友邻）、设置。每项 `h-9`，活跃 `bg-primary-tint text-primary` + 左 2px 墨青条；hover `bg-surface-hover`。移动端折叠为顶部抽屉。

```tsx
<aside className="fixed inset-y-0 left-0 hidden w-60 border-r border-border bg-surface md:block">
  <nav className="flex flex-col gap-1 p-3">
    {groups.map(g => (
      <div key={g.label} className="mt-4 first:mt-0">
        <p className="px-3 pb-1 text-xs uppercase tracking-wider text-subtle">{g.label}</p>
        {g.items.map(item => (
          <a href={item.href} className={cn(
            "flex h-9 items-center gap-2 rounded-sm px-3 text-sm",
            item.active ? "bg-primary-tint text-primary" : "text-muted hover:bg-surface-hover hover:text-foreground"
          )}>
            <item.icon className="size-4" /> {item.label}
          </a>
        ))}
      </div>
    ))}
  </nav>
</aside>
```

### 5.11 图片灯箱 Lightbox

基于 Radix Dialog，全屏 `bg-background/95 backdrop-blur`。图片居中 `max-h-[85vh] object-contain`，下方标题栏（标题 + 拍摄信息 + 序号 `03/12`）。左右切换按钮圆形 `48px` 半透明，支持 ← → / Esc。进入用 View Transitions API 从缩略图缩放放大，降级 fade。

---

## 6. 页面布局设计

### 6.1 公开页面整体骨架

```
┌─────────────────────────────────────┐
│ Header (sticky, 64px)               │
├─────────────────────────────────────┤
│   Main (max-w-content, 居中)        │
├─────────────────────────────────────┤
│ Footer                              │
└─────────────────────────────────────┘
```

顶部 Header 与 Footer 间为 `<main>`，纵向 `padding-block: space-16`。全站 `bg-background` + 2% 噪点纹理（伪元素 + SVG data URI）。

### 6.2 首页布局

聚合流，区块间距 `space-24`，纵向堆叠：

1. **Hero**（左对齐）：衬线大标题 `text-5xl` + 副标题 `text-lg text-muted` + 两入口按钮（最新日记 / 关于我）。右侧留白或极淡水墨纹理。
2. **最新日记**：H2 + 右侧「查看全部」+ 3 张 PostCard 横排（移动纵向）。
3. **精选相册**：标题 + 参差网格（4–6 张，第一张 `col-span-2`）。
4. **最新留言**：标题 + 2 条 MessageCard 横排 + 「去留言」按钮。
5. **关于简介**：单栏短文（衬线、`max-w-prose`）+ 圆形头像 96px 左浮。

### 6.3 日记详情页

```
┌───────────────┬──────────┐
│  文章主体      │  TOC     │  桌面 8/4 栏
│  (max-w-prose)│  (sticky)│
└───────────────┴──────────┘
│  标签 + 分享                    │
│  上一篇 / 下一篇                │
```

- 顶部：分类 Badge + H1 衬线 `text-4xl` + 元信息（日期/字数/阅读时长，等宽 `text-sm text-muted`）。
- 正文：`prose-cn`，H2/H3 进右侧 TOC。
- TOC：`sticky top-20`，当前章节高亮墨青 + 左 2px 线；移动端折叠为顶部下拉。
- 文末：标签行 + 上下篇导航（左右两栏卡片）。
- 移动端：TOC 隐藏，单栏。

### 6.4 相册详情页

顶部：相册标题 + 简介 + 拍摄日期范围。主体：参差 GalleryGrid。点击进 Lightbox。底部返回相册列表。

### 6.5 后台管理布局

```
┌─────────┬───────────────────────┐
│ Sidebar │  Topbar (面包屑+用户)  │
│ (240px) ├───────────────────────┤
│         │  Content (表格/表单)   │
└─────────┴───────────────────────┘
```

左 Sidebar 固定，右内容区 `margin-left: 240px`，内边距 `space-8`。Topbar 左面包屑、右管理员头像 + 退出。移动端 Sidebar 变抽屉，Topbar 左加汉堡。

### 6.6 响应式适配策略

- 移动优先：默认样式面向 `≤640px`，`sm:` 起增强。
- 移动端导航变右侧抽屉（Radix Dialog + 滑入）。
- 多栏（TOC、后台 Sidebar、首页三列）在 `lg` 以下降为单栏。
- 灯箱移动端隐藏左右按钮，改滑动手势。
- 表格窄屏改卡片式纵向堆叠。

---

## 7. 动效与交互

### 7.1 动画规范

| 场景 | 动效 | 时长 / 缓动 |
|---|---|---|
| 页面切换 | 内容 fade + `translate-y-4px` | 200ms `ease-out-soft` |
| 滚动揭示 | `opacity 0→1` + `translate-y-12px→0`，IntersectionObserver | 400ms `ease-out-soft` |
| 卡片 hover | 边框色 + `-translate-y-px` | 200ms |
| 按钮 hover | `brightness` + 颜色 | 150ms |
| 抽屉/弹层 | scale 0.96→1 + opacity（Radix data-state） | 200ms |
| 灯箱打开 | 缩略图→大图缩放（View Transitions）降级 fade | 250ms |
| 主题切换 | 背景色 transition | 200ms |
| 加载骨架 | `bg-surface-hover` shimmer 扫光 | 1.5s 循环 |

```css
@layer utilities {
  .reveal {
    opacity: 0;
    transform: translateY(12px);
    transition: opacity 0.4s var(--ease-out-soft), transform 0.4s var(--ease-out-soft);
  }
  .reveal[data-visible="true"] { opacity: 1; transform: translateY(0); }
}

.skeleton {
  background: linear-gradient(90deg, hsl(var(--surface-hover)) 25%, hsl(var(--border)) 37%, hsl(var(--surface-hover)) 63%);
  background-size: 400% 100%;
  animation: shimmer 1.5s ease-in-out infinite;
}
@keyframes shimmer {
  0% { background-position: 100% 0; }
  100% { background-position: -100% 0; }
}
```

### 7.2 reduced-motion 支持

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

JS 侧滚动揭示读取 `window.matchMedia('(prefers-reduced-motion: reduce)')`，命中则直接显示。

---

## 8. 可访问性 Accessibility 规范

- **语义化**：`<header><nav><main><article><aside><footer>`，标题层级严格递进。
- **颜色对比度**：正文 ≥ 7:1（AAA）；次级 ≥ 4.5:1（AA）；交互 ≥ 3:1。
- **不靠颜色传达信息**：错误态加图标 + 文字；禁用态加 `aria-disabled`。
- **焦点可见**：所有交互元素 `focus-visible:ring-2 ring-primary/40`，禁止裸 `outline: none`。
- **键盘可达**：灯箱/抽屉/下拉用 Radix（内置焦点陷阱 + Esc）；自定义组件补 `role`/`aria-expanded`/`aria-controls`。
- **图片**：必有 `alt`；装饰图 `alt=""`。
- **表单**：每个 input 关联 `<label>`，错误用 `aria-describedby` + `role="alert"`。
- **跳转链接**：首元素「跳到主内容」（`sr-only`，聚焦可见）。
- **动效**：尊重 `prefers-reduced-motion`。
- **语言**：`<html lang="zh-CN">`；代码块标 `lang`。

```tsx
<a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100] focus:rounded-sm focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground">
  跳到主内容
</a>
```

---

## 9. 响应式断点与移动端策略

### 9.1 断点（Tailwind 默认含 2xl）

| 断点 | 宽度 | 目标设备 |
|---|---|---|
| 默认 | `<640px` | 手机竖屏 |
| `sm` | `≥640px` | 手机横 / 小平板竖 |
| `md` | `≥768px` | 平板竖 |
| `lg` | `≥1024px` | 平板横 / 小笔记本 |
| `xl` | `≥1280px` | 桌面 |
| `2xl` | `≥1536px` | 大屏桌面 |

### 9.2 移动端策略

- **导航**：`md` 以下汉堡，抽屉从右侧滑入，含主题切换与登录。
- **栅格**：多栏 `lg` 以下降单栏；相册 `sm` 下 1 列、`sm` 2 列、`lg` 3 列。
- **字号**：Hero 移动 `text-3xl`，桌面 `text-5xl`（`text-3xl md:text-5xl`）。
- **触控目标**：最小 `44×44px`（按钮加 `min-h-11`）。
- **图片**：Next.js `<Image>` 自动 `srcset`，懒加载，占位 blur。
- **灯箱**：移动隐藏左右箭头，支持左右滑动。
- **表格**：窄屏改卡片式（字段名作 label）。
- **安全区**：底部按钮 `pb-[env(safe-area-inset-bottom)]`。
- **性能**：移动端关闭重型动画（大幅视差），首屏只加载关键字体子集。

```tsx
<Dialog open={open} onOpenChange={setOpen}>
  <DialogTrigger asChild>
    <Button variant="ghost" className="md:hidden" aria-label="打开菜单">
      <Menu className="size-5" />
    </Button>
  </DialogTrigger>
  <DialogContent className="inset-y-0 right-0 left-auto m-0 h-full w-80 max-w-[85vw] rounded-none border-l p-0">
    <nav className="flex flex-col gap-1 p-4">
      {navItems.map(item => <MobileNavItem key={item.href} {...item} />)}
    </nav>
  </DialogContent>
</Dialog>
```

---

## 10. 主题覆盖机制（如何换皮 / 换布局）

本博客支持主题系统。主题 = **Token 取值** + **布局模板**。本节说明如何在不改业务代码的前提下替换外观。

### 10.1 主题的组成

```
themes/<name>/
  ├─ theme.config.ts   # 元信息 + 继承声明
  ├─ tokens.css        # @theme 变量（第 2-4 节定义的全部 token）
  ├─ layouts/          # 布局模板（覆盖默认）
  └─ components/       # 可选：覆盖单个组件
```

### 10.2 Token 契约（必须实现）

任何主题的 `tokens.css` 必须提供下列 CSS 变量（变量名固定，取值可变）。这是主题与组件之间的契约：

| 分类 | 变量 |
|------|------|
| 色彩 | `--background` `--surface` `--surface-hover` `--border` `--border-strong` `--foreground` `--muted` `--subtle` `--primary` `--primary-foreground` `--primary-tint` `--accent` `--accent-tint` `--success` `--warning` `--error` `--info` |
| 字体 | `--font-serif` `--font-sans` `--font-mono` |
| 圆角 | `--radius-xs/sm/md/lg/xl` |
| 容器 | `--container-prose` `--container-content` `--container-wide` |
| 动效 | `--ease-out-soft` `--ease-in-out-soft` |

组件代码引用这些变量（如 `bg-surface text-foreground`），换主题时变量取值变化，组件自动适配。

### 10.3 布局模板契约

主题可在 `layouts/` 覆盖以下布局组件（props 契约固定）：

| 布局 | 文件 | Props | 职责 |
|------|------|-------|------|
| `Header` | `Header.tsx` | `{ navItems, currentPath }` | 顶部导航 |
| `Footer` | `Footer.tsx` | `{ settings }` | 页脚 |
| `PostLayout` | `PostLayout.tsx` | `{ post, children }` | 日记详情骨架 |
| `PostListLayout` | `PostListLayout.tsx` | `{ posts, pagination }` | 列表页骨架 |
| `GalleryLayout` | `GalleryLayout.tsx` | `{ album, photos }` | 相册详情骨架 |
| `ArchiveLayout` | `ArchiveLayout.tsx` | `{ archive }` | 归档骨架 |

覆盖时必须接收相同 props，保证业务层调用不变。

### 10.4 组件级覆盖

主题可在 `components/` 放同名组件覆盖默认实现（如 `PostCard.tsx`），主题引擎优先解析主题目录的版本。

### 10.5 主题继承（子主题）

主题可声明 `extends: 'parent'`，仅覆盖部分 token/layout，其余继承父主题：

```typescript
// themes/dark-ink/theme.config.ts
import inkstone from '../inkstone/theme.config'
export default { ...inkstone, name: 'dark-ink', extends: 'inkstone', tokens: './tokens.css' }
```

### 10.6 切换主题

在 `themes.config.ts` 指定当前主题，重新构建即生效（编译时集成）：

```typescript
export const currentTheme = 'inkstone'
export const resolvedTheme = inkstone
```

> 主题完整开发流程、调试方法、发布规范见 [主题开发文档](../themes/THEME_DEV.md)。

---

## 附录：落地检查清单

- [ ] 仅使用墨青作为强调色，无紫/粉渐变（默认主题 inkstone）
- [ ] 圆角分级使用，未出现全场 `rounded-2xl`
- [ ] 标题 Noto Serif SC，正文 Noto Sans SC，数字 JetBrains Mono
- [ ] 正文最大宽度 `68ch`，行高 `1.75`
- [ ] hover 不用 `scale-105`，改用边框色 / 颜色 / `translate-y`
- [ ] 1px 栏间线作分隔，无粗线条
- [ ] 暗色模式背景为蓝灰炭黑，非纯黑
- [ ] 所有交互元素有 `focus-visible` 样式
- [ ] `prefers-reduced-motion` 已处理
- [ ] 图片有 `alt`，表单有 `label`
- [ ] 自定义主题实现了完整 Token 契约（10.2）
- [ ] 自定义布局组件接收契约规定的 Props（10.3）

---

*文档版本：v2.0 · 默认主题 inkstone · 支持主题系统 · 最后更新 2026-06-15*
