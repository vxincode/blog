import Link from 'next/link'
import { getAdminPosts } from '@/lib/db/queries/posts'
import { getAdminMoments } from '@/lib/db/queries/moments'
import { db } from '@/lib/db'
import { guestbookMessages, friendRequests } from '@/lib/db/schema'
import { eq, sql } from 'drizzle-orm'

export default async function AdminDashboard() {
  const [allPosts, allMoments, pendingMessages, pendingFriends] = await Promise.all([
    getAdminPosts(),
    getAdminMoments(),
    db.select({ count: sql<number>`count(*)::int` }).from(guestbookMessages).where(eq(guestbookMessages.status, 'pending')),
    db.select({ count: sql<number>`count(*)::int` }).from(friendRequests).where(eq(friendRequests.status, 'pending')),
  ])

  const published = allPosts.filter((p) => p.status === 'published').length
  const drafts = allPosts.filter((p) => p.status === 'draft').length
  const totalViews = allPosts.reduce((s, p) => s + p.viewCount, 0)
  const momentsCount = allMoments.filter((m) => m.status === 'published').length

  const stats = [
    { label: '已发布文章', value: published, href: '/admin/posts' },
    { label: '草稿', value: drafts, href: '/admin/posts' },
    { label: '瞬间', value: momentsCount, href: '/admin/moments' },
    { label: '总浏览', value: totalViews, href: '/admin/posts' },
    { label: '待审留言', value: pendingMessages[0]?.count ?? 0, href: '/admin/guestbook' },
    { label: '待审友邻', value: pendingFriends[0]?.count ?? 0, href: '/admin/friends' },
  ]

  return (
    <div>
      <h1 className="mb-6 font-serif text-2xl font-semibold">仪表盘</h1>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {stats.map((s) => (
          <Link
            key={s.label}
            href={s.href}
            className="rounded-lg border border-border bg-background p-4 transition-colors hover:border-primary"
          >
            <p className="text-2xl font-semibold">{s.value}</p>
            <p className="mt-1 text-sm text-muted-foreground">{s.label}</p>
          </Link>
        ))}
      </div>

      <div className="mt-8">
        <Link
          href="/admin/posts/new"
          className="inline-flex items-center rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground transition hover:opacity-90"
        >
          写新文章
        </Link>
      </div>
    </div>
  )
}
