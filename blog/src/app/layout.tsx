import type { Metadata } from 'next'
import './globals.css'
import { Toaster } from '@/components/ui/sonner'
import { ThemeProvider } from '@/components/theme-provider'
import { getSiteSettings } from '@/lib/db/queries/settings'

// 不使用 next/font/google：CJK 字体（Noto Sans/Serif SC）会被切成 ~200 个 unicode-range
// 分片自托管（约 8MB），浏览器按页面中文逐片拉取，首屏多出 1MB+ 和几十个请求。
// 改用系统字体栈（PingFang/微软雅黑/Noto 等），零字体下载，且构建期不再依赖 Google Fonts。


export async function generateMetadata(): Promise<Metadata> {
  const base = process.env.APP_URL ?? 'http://localhost:3000'
  // DB 读取失败时降级为默认值，避免整站 metadata 生成崩溃
  const settings = await getSiteSettings().catch(() => null)
  const siteName = settings?.siteName ?? '我的博客'
  const description = settings?.siteDescription ?? '个人博客'

  return {
    metadataBase: new URL(base),
    title: { default: siteName, template: `%s · ${siteName}` },
    description,
    keywords: settings?.seoKeywords ?? undefined,
    openGraph: {
      type: 'website',
      url: base,
      siteName,
      description,
      ...(settings?.logoUrl ? { images: [settings.logoUrl] } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title: siteName,
      description,
      ...(settings?.logoUrl ? { images: [settings.logoUrl] } : {}),
    },
  }
}

// 防主题闪烁：在 hydration 前同步执行，按 localStorage / 系统偏好给 <html> 加 dark class。
// 必须内联在 <head> 里且同步运行，否则首帧会按默认配色渲染后再切换（FOUC）。
const themeInitScript = `(function(){try{var t=localStorage.getItem('theme');var d=t==='dark'||((t==='system'||!t)&&matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',d);}catch(e){}})()`

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN" suppressHydrationWarning className="h-full antialiased">
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="flex min-h-full flex-col bg-background text-foreground">
        <ThemeProvider>{children}</ThemeProvider>
        <Toaster richColors position="top-center" />
      </body>
    </html>
  )
}
