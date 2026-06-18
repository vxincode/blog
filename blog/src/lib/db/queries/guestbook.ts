import { db } from '@/lib/db'
import { guestbookMessages } from '@/lib/db/schema'
import { eq, desc, sql } from 'drizzle-orm'
import { cache } from '@/lib/cache'

export type GuestbookMessage = typeof guestbookMessages.$inferSelect

/** 已审核通过的留言（公开，不含 email/ip） */
export async function getGuestbookMessages(page = 1, pageSize = 20) {
  return cache(
    `guestbook:${page}:${pageSize}`,
    ['guestbook'],
    async () => {
      const items = await db
        .select({
          id: guestbookMessages.id,
          nickname: guestbookMessages.nickname,
          content: guestbookMessages.content,
          createdAt: guestbookMessages.createdAt,
        })
        .from(guestbookMessages)
        .where(eq(guestbookMessages.status, 'approved'))
        .orderBy(desc(guestbookMessages.createdAt))
        .limit(pageSize)
        .offset((page - 1) * pageSize)

      const [countRow] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(guestbookMessages)
        .where(eq(guestbookMessages.status, 'approved'))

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
    120,
  )
}

/** 后台：按状态查（含全部字段） */
export async function getAdminGuestbookMessages(status?: 'pending' | 'approved' | 'rejected') {
  // drizzle 的 .where() 返回新的 builder，必须重新赋值，否则过滤条件被丢弃
  let query = db.select().from(guestbookMessages).$dynamic()
  if (status) {
    query = query.where(eq(guestbookMessages.status, status))
  }
  return query.orderBy(desc(guestbookMessages.createdAt))
}
