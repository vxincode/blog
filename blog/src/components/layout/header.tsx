'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import type { NavItem } from '@/lib/navigation'
import { ThemeToggle } from '@/components/theme-toggle'
import { cn } from '@/lib/utils'

export function Header({
  navItems,
  siteName = '我的博客',
  logoUrl,
}: {
  navItems?: NavItem[]
  siteName?: string
  logoUrl?: string | null
}) {
  const pathname = usePathname()
  const items = navItems ?? []
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const closeMenu = () => setMenuOpen(false)

  // 点击菜单外部时关闭
  useEffect(() => {
    if (!menuOpen) return
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [menuOpen])

  return (
    <header className="sticky top-0 z-50 border-b border-border bg-card/80 backdrop-blur-md">
      <nav className="mx-auto flex h-16 max-w-[var(--container-content)] items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* 品牌名 / LOGO */}
        <Link href="/" className="flex shrink-0 items-center gap-2">
          {logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logoUrl} alt={siteName} className="h-8 w-auto object-contain" />
          ) : (
            <span className="font-serif text-lg font-semibold tracking-tight">
              {siteName}
              <span className="text-primary"> ·</span>
            </span>
          )}
        </Link>

        {/* 桌面导航 */}
        <ul className="hidden items-center gap-1 md:flex">
          {items.map((item) => {
            const isActive = pathname === item.href || pathname.startsWith(item.href + '/')
            return (
              <li key={`${item.label}-${item.href}`}>
                <Link
                  href={item.href}
                  target={item.openInNewTab ? '_blank' : undefined}
                  rel={item.openInNewTab ? 'noopener noreferrer' : undefined}
                  className={cn(
                    'relative px-3 py-2 text-sm transition-colors duration-200',
                    isActive ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  {item.label}
                  {isActive && (
                    <span className="absolute inset-x-3 -bottom-[1px] h-0.5 rounded-full bg-primary" />
                  )}
                </Link>
              </li>
            )
          })}
        </ul>

        {/* 右侧操作区 */}
        <div className="flex items-center gap-1">
          <ThemeToggle />
          {/* 移动端：极简文字菜单 */}
          <div className="relative md:hidden" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              className="cursor-pointer rounded-sm px-2 py-1 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
              aria-expanded={menuOpen}
              aria-haspopup="menu"
            >
              菜单
            </button>
            {menuOpen && (
              <ul className="absolute right-0 top-full mt-2 min-w-32 rounded-md border border-border bg-card p-1 shadow-lg shadow-black/10">
                {items.map((item) => {
                  const isActive = pathname === item.href || pathname.startsWith(item.href + '/')
                  return (
                    <li key={`mobile-${item.label}-${item.href}`} className="my-0.5 first:mt-0 last:mb-0">
                      <Link
                        href={item.href}
                        onClick={closeMenu}
                        target={item.openInNewTab ? '_blank' : undefined}
                        rel={item.openInNewTab ? 'noopener noreferrer' : undefined}
                        className={cn(
                          'block rounded-md px-3 py-2 text-sm transition-colors',
                          isActive
                            ? 'bg-accent text-foreground'
                            : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                        )}
                      >
                        {item.label}
                      </Link>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </div>
      </nav>
    </header>
  )
}
