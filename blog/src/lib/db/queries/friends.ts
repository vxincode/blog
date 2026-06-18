import { db } from '@/lib/db'
import { friends, friendRequests } from '@/lib/db/schema'
import { eq, asc, desc } from 'drizzle-orm'
import { cache } from '@/lib/cache'

export type Friend = typeof friends.$inferSelect
export type FriendRequest = typeof friendRequests.$inferSelect

/** 可见友邻列表（公开） */
export async function getFriends() {
  return cache('friends', ['friends'], () =>
    db
      .select()
      .from(friends)
      .where(eq(friends.isVisible, true))
      .orderBy(asc(friends.sortOrder)),
  )
}

/** 后台：全部友邻（含隐藏） */
export async function getAdminFriends() {
  return db.select().from(friends).orderBy(asc(friends.sortOrder))
}

/** 后台：友邻申请列表 */
export async function getFriendRequests(status?: 'pending' | 'approved' | 'rejected') {
  let query = db.select().from(friendRequests).$dynamic()
  // drizzle 的 .where() 返回新的 builder，必须重新赋值，否则过滤条件被丢弃
  if (status) query = query.where(eq(friendRequests.status, status))
  return query.orderBy(desc(friendRequests.createdAt))
}
