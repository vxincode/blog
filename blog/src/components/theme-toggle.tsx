'use client'

import { useTheme } from '@/components/theme-provider'
import { Sun, Moon } from 'lucide-react'

/**
 * 主题切换按钮。
 *
 * 图标在 SSR 时按 'light' 渲染（服务器无 window），客户端 hydration 后可能变为 dark。
 * 这里不再用 mounted + effect 的两阶段渲染（会触发 React 19 set-state-in-effect 规则，
 * 且引入额外渲染），而是用 suppressHydrationWarning 让图标差异被静默接受——
 * 因为首屏防闪烁由 layout 里的内联脚本处理，图标错配仅是一帧的视觉细节，无功能影响。
 */
export function ThemeToggle() {
  const { theme, setTheme, resolvedTheme } = useTheme()

  const isDark = resolvedTheme === 'dark'

  function cycleTheme() {
    if (theme === 'system') {
      setTheme(isDark ? 'light' : 'dark')
    } else if (theme === 'dark') {
      setTheme('light')
    } else {
      setTheme('dark')
    }
  }

  return (
    <button
      onClick={cycleTheme}
      className="inline-flex size-9 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
      aria-label={`当前主题: ${theme}，点击切换`}
      title={`当前: ${theme}`}
    >
      <span suppressHydrationWarning>
        {isDark ? <Moon className="size-4" /> : <Sun className="size-4" />}
      </span>
    </button>
  )
}
