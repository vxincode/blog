import { db } from '@/lib/db'
import { comments, posts } from '@/lib/db/schema'
import { eq, desc, and, sql } from 'drizzle-orm'
import { cache } from '@/lib/cache'

/** 前台：某文章下已审核通过的评论（扁平数组，不含 email/ip，前台递归渲染成树） */
export async function getApprovedComments(postId: string) {
  return cache(
    `comments:${postId}`,
    ['comments'],
    () =>
      db
        .select({
          id: comments.id,
          postId: comments.postId,
          parentId: comments.parentId,
          nickname: comments.nickname,
          content: comments.content,
          isAdmin: comments.isAdmin,
          createdAt: comments.createdAt,
        })
        .from(comments)
        .where(and(eq(comments.postId, postId), eq(comments.status, 'approved')))
        .orderBy(desc(comments.createdAt)),
  )
}

/** 前台：统计某文章已审核通过的评论数 */
export async function getApprovedCommentCount(postId: string): Promise<number> {
  return cache(
    `comments:count:${postId}`,
    ['comments'],
    async () => {
      const [row] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(comments)
        .where(and(eq(comments.postId, postId), eq(comments.status, 'approved')))
      return row?.count ?? 0
    },
  )
}

/** 后台：按状态查评论（全字段 + 文章标题/slug，可选 status 过滤） */
export async function getAdminComments(status?: 'pending' | 'approved' | 'rejected') {
  let query = db
    .select({
      comment: comments,
      postTitle: posts.title,
      postSlug: posts.slug,
    })
    .from(comments)
    .leftJoin(posts, eq(comments.postId, posts.id))
    .$dynamic()
  if (status) {
    query = query.where(eq(comments.status, status))
  }
  const rows = await query.orderBy(desc(comments.createdAt))
  return rows.map((r) => ({
    ...r.comment,
    postTitle: r.postTitle ?? '(已删除)',
    postSlug: r.postSlug,
  }))
}
