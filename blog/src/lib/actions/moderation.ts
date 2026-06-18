'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { db } from '@/lib/db'
import { guestbookMessages, friends, friendRequests, comments } from '@/lib/db/schema'
import { eq, and, inArray, sql } from 'drizzle-orm'
import { requireAdmin } from '@/lib/auth'
import { notifyCommentApproved } from '@/lib/notifications'
import { invalidate } from '@/lib/cache'

// ==================== 留言审核 ====================

export async function reviewGuestbook(messageId: string, action: 'approve' | 'reject') {
  await requireAdmin()
  const status = action === 'approve' ? 'approved' : 'rejected'
  await db.update(guestbookMessages).set({ status }).where(eq(guestbookMessages.id, messageId))
  revalidatePath('/guestbook')
  revalidatePath('/admin/guestbook')
  revalidatePath('/')
  await invalidate('guestbook')
}

export async function deleteGuestbook(messageId: string) {
  await requireAdmin()
  await db.delete(guestbookMessages).where(eq(guestbookMessages.id, messageId))
  revalidatePath('/guestbook')
  revalidatePath('/admin/guestbook')
  await invalidate('guestbook')
}

// ==================== 友邻申请审核 ====================

export async function reviewFriendRequest(requestId: string, action: 'approve' | 'reject') {
  await requireAdmin()
  const status = action === 'approve' ? 'approved' : 'rejected'

  if (action === 'approve') {
    // 事务保证原子：insert friend + update request 状态要么全成功要么全回滚。
    // 条件更新(status='pending')防并发/重复点击产生重复友邻。
    await db.transaction(async (tx) => {
      const [req] = await tx
        .select()
        .from(friendRequests)
        .where(eq(friendRequests.id, requestId))
        .limit(1)
      if (!req) return
      if (req.status !== 'pending') return // 已处理过，幂等返回

      const [{ maxOrder }] = await tx
        .select({ maxOrder: sql<number>`coalesce(max(${friends.sortOrder}), -1) + 1` })
        .from(friends)

      await tx.insert(friends).values({
        name: req.name,
        url: req.url,
        avatar: req.avatar,
        description: req.description,
        isVisible: true,
        sortOrder: maxOrder,
      })

      await tx
        .update(friendRequests)
        .set({ status })
        .where(and(eq(friendRequests.id, requestId), eq(friendRequests.status, 'pending')))
    })
  } else {
    await db.update(friendRequests).set({ status }).where(eq(friendRequests.id, requestId))
  }

  revalidatePath('/friends')
  revalidatePath('/admin/friends')
  await invalidate('friends')
}

export async function deleteFriendRequest(requestId: string) {
  await requireAdmin()
  await db.delete(friendRequests).where(eq(friendRequests.id, requestId))
  revalidatePath('/admin/friends')
}

// ==================== 友邻 CRUD ====================

export async function deleteFriend(friendId: string) {
  await requireAdmin()
  await db.delete(friends).where(eq(friends.id, friendId))
  revalidatePath('/friends')
  revalidatePath('/admin/friends')
  await invalidate('friends')
  redirect('/admin/friends')
}

export async function toggleFriendVisibility(friendId: string, current: boolean) {
  await requireAdmin()
  await db.update(friends).set({ isVisible: !current }).where(eq(friends.id, friendId))
  revalidatePath('/friends')
  revalidatePath('/admin/friends')
  await invalidate('friends')
}

// ==================== 评论审核 ====================

export async function reviewComment(commentId: string, action: 'approve' | 'reject') {
  await requireAdmin()
  const status = action === 'approve' ? 'approved' : 'rejected'
  await db.update(comments).set({ status }).where(eq(comments.id, commentId))

  // 审核通过时：通知父评论作者（如回复通知邮件）
  if (action === 'approve') {
    try {
      const [comment] = await db.select().from(comments).where(eq(comments.id, commentId)).limit(1)
      let parent: typeof comment | null = null
      if (comment?.parentId) {
        const [p] = await db.select().from(comments).where(eq(comments.id, comment.parentId)).limit(1)
        parent = p ?? null
      }
      if (comment) {
        notifyCommentApproved(comment, parent).catch(() => {})
      }
    } catch {
      // 通知失败不影响审核流程
    }
  }

  revalidatePath('/articles/[slug]', 'page')
  revalidatePath('/admin/comments')
  await invalidate('comments')
}

/** 递归删除评论及其所有子孙评论 */
export async function deleteComment(commentId: string) {
  await requireAdmin()
  // 收集所有后代 id（BFS）
  const idsToDelete: string[] = [commentId]
  let frontier: string[] = [commentId]
  while (frontier.length > 0) {
    const children = await db
      .select({ id: comments.id })
      .from(comments)
      .where(inArray(comments.parentId, frontier))
    const childIds = children.map((c) => c.id)
    if (childIds.length === 0) break
    idsToDelete.push(...childIds)
    frontier = childIds
  }
  await db.delete(comments).where(inArray(comments.id, idsToDelete))
  revalidatePath('/articles/[slug]', 'page')
  revalidatePath('/admin/comments')
  await invalidate('comments')
}
