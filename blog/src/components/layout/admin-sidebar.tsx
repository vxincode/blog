'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { FileText, Image, FolderArchive, Settings, MessageSquare, Users, LayoutDashboard, LogOut, Sparkles, Compass, MessagesSquare, Menu, X } from 'lucide-react'

const NAV = [
  { group: '内容', items: [
    { label: '仪表盘', href: '/admin', icon: LayoutDashboard },
    { label: '文章', href: '/admin/posts', icon: FileText },
    { label: '瞬间', href: '/admin/moments', icon: Sparkles },
    { label: '相册', href: '/admin/gallery', icon: Image },
    { label: '页面', href: '/admin/pages', icon: FolderArchive },
    { label: '导航', href: '/admin/navigation', icon: Compass },
  ]},
  { group: '互动', items: [
    { label: '评论', href: '/admin/comments', icon: MessagesSquare },
    { label: '留言', href: '/admin/guestbook', icon: MessageSquare },
    { label: '友邻', href: '/admin/friends', icon: Users },
  ]},
  { group: '系统', items: [
    { label: '设置', href: '/admin/settings', icon: Settings },
  ]},
]

// 导航项列表：声明在组件外部，避免每次渲染重建。
// 提到顶层后通过 props 把 pathname / onNavigate 传进去，状态不再丢失。
function NavItems({ pathname, onNavigate }: { pathname: string; onNavigate: () => void }) {
  return (
    <>
      {NAV.map((section) => (
        <div key={section.group}>
          <p className="px-3 pb-1 text-xs font-medium uppercase tracking-wider text-muted-foreground">
            {section.group}
          </p>
          {section.items.map((item) => {
            const active = pathname === item.href || (item.href !== '/admin' && pathname.startsWith(item.href))
            const Icon = item.icon
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                className={`flex h-9 items-center gap-2 rounded-md px-3 text-sm transition-colors ${
                  active
                    ? 'bg-primary/10 text-primary'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                }`}
              >
                <Icon className="size-4" />
                {item.label}
              </Link>
            )
          })}
        </div>
      ))}
    </>
  )
}

function LogoutButton() {
  return (
    <form action="/api/auth/logout" method="post">
      <button
        type="submit"
        className="flex h-9 w-full items-center gap-2 rounded-md px-3 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        <LogOut className="size-4" /> 退出登录
      </button>
    </form>
  )
}

export function AdminSidebar() {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)

  return (
    <>
      {/* 移动端顶部菜单按钮 */}
      <button
        onClick={() => setOpen(true)}
        className="fixed left-4 top-3 z-40 inline-flex size-10 items-center justify-center rounded-md border border-border bg-background md:hidden"
        aria-label="打开菜单"
      >
        <Menu className="size-5" />
      </button>

      {/* 移动端遮罩 */}
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/30 md:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      {/* 侧边栏：桌面固定，移动端抽屉 */}
      <aside
        className={`fixed left-0 top-0 z-50 flex h-screen w-56 shrink-0 flex-col border-r border-border bg-background transition-transform duration-200 md:sticky md:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-border px-5">
          <span className="font-serif text-lg font-semibold">管理后台</span>
          <button
            onClick={() => setOpen(false)}
            className="inline-flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted md:hidden"
            aria-label="关闭菜单"
          >
            <X className="size-5" />
          </button>
        </div>
        <nav className="flex-1 flex-col gap-4 overflow-y-auto p-3">
          <NavItems pathname={pathname} onNavigate={close} />
        </nav>
        <div className="border-t border-border p-3">
          <LogoutButton />
        </div>
      </aside>
    </>
  )
}
