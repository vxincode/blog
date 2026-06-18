import { db } from '@/lib/db'
import { navItems, pages } from '@/lib/db/schema'
import { eq, asc } from 'drizzle-orm'
import { cache } from '@/lib/cache'

export type NavItemRow = typeof navItems.$inferSelect

/**
 * 前台：获取可见导航项，已解析为最终可用的链接。
 * type=page 的项会联表查出 slug，拼出 /{slug}；
 * type=custom 的项直接用 href。
 */
export async function getVisibleNavItems() {
  // 导航依赖 navItems 与 pages（type=page 时联表取 slug / 状态），两个标签都挂上
  return cache('nav:visible', ['nav', 'pages'], async () => {
    const rows = await db
      .select({
        id: navItems.id,
        label: navItems.label,
        type: navItems.type,
        href: navItems.href,
        pageId: navItems.pageId,
        openInNewTab: navItems.openInNewTab,
        sortOrder: navItems.sortOrder,
        // 关联页面的 slug（type=page 时用于拼链接）
        pageSlug: pages.slug,
        pageStatus: pages.status,
      })
      .from(navItems)
      .leftJoin(pages, eq(navItems.pageId, pages.id))
      .where(eq(navItems.isVisible, true))
      .orderBy(asc(navItems.sortOrder), asc(navItems.createdAt))

    return rows.map((r) => {
      let href = r.href ?? '#'
      let hiddenByPageStatus = false
      if (r.type === 'page') {
        if (r.pageSlug) {
          href = `/${r.pageSlug}`
          // 关联的页面若未发布，前台不展示该项
          if (r.pageStatus !== 'published') hiddenByPageStatus = true
        } else {
          // pageId 指向的页面已删除
          hiddenByPageStatus = true
        }
      }
      return {
        id: r.id,
        label: r.label,
        href,
        openInNewTab: r.openInNewTab,
        hidden: hiddenByPageStatus,
      }
    })
  })
}

/** 后台：全部导航项，带关联页面信息 */
export async function getAdminNavItems() {
  return db
    .select({
      id: navItems.id,
      label: navItems.label,
      type: navItems.type,
      href: navItems.href,
      pageId: navItems.pageId,
      sortOrder: navItems.sortOrder,
      isVisible: navItems.isVisible,
      openInNewTab: navItems.openInNewTab,
      createdAt: navItems.createdAt,
      pageTitle: pages.title,
      pageSlug: pages.slug,
      pageStatus: pages.status,
    })
    .from(navItems)
    .leftJoin(pages, eq(navItems.pageId, pages.id))
    .orderBy(asc(navItems.sortOrder), asc(navItems.createdAt))
}

/** 后台：按 id 查（带关联页面） */
export async function getNavItemById(id: string) {
  const [row] = await db
    .select({
      id: navItems.id,
      label: navItems.label,
      type: navItems.type,
      href: navItems.href,
      pageId: navItems.pageId,
      sortOrder: navItems.sortOrder,
      isVisible: navItems.isVisible,
      openInNewTab: navItems.openInNewTab,
    })
    .from(navItems)
    .where(eq(navItems.id, id))
    .limit(1)
  return row ?? null
}
