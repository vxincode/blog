import { db } from '@/lib/db'
import { moments } from '@/lib/db/schema'
import { eq, desc, sql } from 'drizzle-orm'
import { cache } from '@/lib/cache'

export type Moment = typeof moments.$inferSelect

/** 已发布瞬间（公开时间线，分页） */
export async function getMoments(page = 1, pageSize = 20) {
  return cache(
    `moments:${page}:${pageSize}`,
    ['moments'],
    async () => {
      const items = await db
        .select()
        .from(moments)
        .where(eq(moments.status, 'published'))
        .orderBy(desc(moments.publishedAt))
        .limit(pageSize)
        .offset((page - 1) * pageSize)

      const [countRow] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(moments)
        .where(eq(moments.status, 'published'))

      return {
        items,
        pagination: {
          page,
          pageSize,
          total: countRow?.count ?? 0,
          totalPages: Math.ceil((countRow?.count ?? 0) / pageSize),
        },
      }
    },
  )
}

/** 后台：全部瞬间 */
export async function getAdminMoments() {
  return db.select().from(moments).orderBy(desc(moments.createdAt))
}

/** 后台：按 id 查 */
export async function getMomentById(id: string) {
  const [m] = await db.select().from(moments).where(eq(moments.id, id)).limit(1)
  return m ?? null
}
