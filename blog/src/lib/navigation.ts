import { getVisibleNavItems } from '@/lib/db/queries/navItems'

// 公开导航项
export interface NavItem {
  label: string
  href: string
  openInNewTab?: boolean
}

// 核心导航（fallback：nav_items 表为空时用，避免空数据库前台无导航）
export const CORE_NAV: NavItem[] = [
  { label: '首页', href: '/' },
  { label: '文章', href: '/articles' },
  { label: '瞬间', href: '/moments' },
  { label: '相册', href: '/gallery' },
  { label: '归档', href: '/archive' },
  { label: '友邻', href: '/friends' },
  { label: '留言', href: '/guestbook' },
  { label: '关于', href: '/about' },
]

/**
 * 解析前台导航：从数据库读取，过滤掉关联页面未发布/已删除的项。
 * 表为空时回退到 CORE_NAV。
 */
export async function getNavItemsResolved(): Promise<NavItem[]> {
  const rows = await getVisibleNavItems()
  const visible = rows.filter((r) => !r.hidden)
  if (visible.length === 0) return CORE_NAV
  return visible.map((r) => ({ label: r.label, href: r.href, openInNewTab: r.openInNewTab }))
}
