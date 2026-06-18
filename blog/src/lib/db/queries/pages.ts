import { db } from '@/lib/db'
import { pages } from '@/lib/db/schema'
import { eq, asc, desc } from 'drizzle-orm'
import { cache } from '@/lib/cache'

export type PageRow = typeof pages.$inferSelect

export async function getPageBySlug(slug: string) {
  return cache(`page:${slug}`, ['pages'], async () => {
    const [row] = await db.select().from(pages).where(eq(pages.slug, slug)).limit(1)
    return row ?? null
  })
}

/** 后台：全部页面（按创建时间倒序） */
export async function getAdminPages() {
  return db.select().from(pages).orderBy(desc(pages.createdAt))
}

/** 后台：按 id 查 */
export async function getPageById(id: string) {
  const [row] = await db.select().from(pages).where(eq(pages.id, id)).limit(1)
  return row ?? null
}

/** 前台：全部已发布页面（供 sitemap 等） */
export async function getPublishedPages() {
  return cache(
    'pages:published',
    ['pages'],
    () =>
      db
        .select({ id: pages.id, title: pages.title, slug: pages.slug, updatedAt: pages.updatedAt })
        .from(pages)
        .where(eq(pages.status, 'published'))
        .orderBy(asc(pages.title)),
    1800,
  )
}

/** 后台：已发布页面（供导航项关联下拉选择） */
export async function getPublishedPagesForSelect() {
  return db
    .select({ id: pages.id, title: pages.title, slug: pages.slug })
    .from(pages)
    .where(eq(pages.status, 'published'))
    .orderBy(asc(pages.title))
}
