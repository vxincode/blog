'use client'

import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from 'react'

type Theme = 'light' | 'dark' | 'system'
type Resolved = 'light' | 'dark'

interface ThemeContextValue {
  theme: Theme
  resolvedTheme: Resolved
  setTheme: (t: Theme) => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)
const STORAGE_KEY = 'theme'

function getSystemTheme(): Resolved {
  if (typeof window === 'undefined') return 'light'
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function resolve(theme: Theme): Resolved {
  return theme === 'system' ? getSystemTheme() : theme
}

/**
 * 主题提供者。
 *
 * 设计要点（消除 FOUC 闪烁 + 满足 React 19 严格规则）：
 * - 初始 theme 用 lazy initializer 从 localStorage 同步读出，避免 "先渲染默认值再 effect 改回"
 *   的两阶段，根本上杜绝闪烁。
 * - DOM 副作用（写 <html>.classList、订阅 matchMedia）收敛到单个 effect，
 *   该 effect 只做"把外部系统同步成最新状态"，不在其中 setState 回来。
 * - 真正的首屏防闪烁由 layout.tsx 注入的内联 <script> 负责（在 hydration 前就设好 class），
 *   这里只负责交互后的更新。
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  // lazy init：SSR 时返回 'system'（与内联脚本兜底一致），客户端首渲染即读 localStorage。
  const [theme, setThemeState] = useState<Theme>(() => {
    if (typeof window === 'undefined') return 'system'
    return (localStorage.getItem(STORAGE_KEY) as Theme | null) ?? 'system'
  })
  const [resolvedTheme, setResolvedTheme] = useState<Resolved>(() => resolve(theme))

  // 副作用同步：theme 变化或系统主题变化时，更新 resolvedTheme 与 <html> class。
  // 这里 setResolvedTheme 是"记录派生值"——只有当外部源真正变化时才写。
  useEffect(() => {
    const apply = () => {
      const next = resolve(theme)
      setResolvedTheme((prev) => (prev === next ? prev : next))
      document.documentElement.classList.toggle('dark', next === 'dark')
    }
    apply()

    // 仅在 system 模式下监听系统主题变化
    if (theme !== 'system') return
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    mq.addEventListener('change', apply)
    return () => mq.removeEventListener('change', apply)
  }, [theme])

  const setTheme = useCallback((t: Theme) => {
    setThemeState(t)
    localStorage.setItem(STORAGE_KEY, t)
  }, [])

  return (
    <ThemeContext.Provider value={{ theme, resolvedTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) {
    // 兜底：防止在 Provider 外调用时崩溃
    return {
      theme: 'system' as Theme,
      resolvedTheme: 'light' as const,
      setTheme: () => {},
    }
  }
  return ctx
}
