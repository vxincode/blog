import Link from 'next/link'
import Image from 'next/image'
import { getFriendRequests, getAdminFriends } from '@/lib/db/queries/friends'
import { formatDate } from '@/lib/utils'
import { ReviewButtons } from '@/components/admin/review-buttons'
import {
  reviewFriendRequest,
  deleteFriendRequest,
  deleteFriend,
  toggleFriendVisibility,
} from '@/lib/actions/moderation'

export const metadata = { title: '友邻管理' }

export default async function AdminFriendsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>
}) {
  const { tab } = await searchParams
  const currentTab = (tab as 'requests' | 'list') ?? 'requests'

  const [requests, friends] = await Promise.all([
    getFriendRequests('pending'),
    getAdminFriends(),
  ])

  return (
    <div>
      <h1 className="mb-6 font-serif text-2xl font-semibold">友邻管理</h1>

      {/* Tab */}
      <div className="mb-6 flex gap-1 border-b border-border">
        <Link
          href="/admin/friends?tab=requests"
          className={`-mb-px border-b-2 px-4 py-2 text-sm transition-colors ${
            currentTab === 'requests' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          待审申请{requests.length > 0 && <span className="ml-1 rounded-full bg-primary px-1.5 text-xs text-primary-foreground">{requests.length}</span>}
        </Link>
        <Link
          href="/admin/friends?tab=list"
          className={`-mb-px border-b-2 px-4 py-2 text-sm transition-colors ${
            currentTab === 'list' ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          友邻列表（{friends.length}）
        </Link>
      </div>

      {currentTab === 'requests' ? (
        requests.length === 0 ? (
          <p className="py-12 text-center text-muted-foreground">暂无待审核申请</p>
        ) : (
          <ul className="space-y-3">
            {requests.map((r) => (
              <li key={r.id} className="rounded-lg border border-border p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                      <span className="font-medium">{r.name}</span>
                      <a href={r.url} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline">
                        {r.url}
                      </a>
                      {r.email && <span className="text-xs text-muted-foreground">{r.email}</span>}
                      <time className="font-mono text-xs text-muted-foreground">{formatDate(r.createdAt)}</time>
                    </div>
                    {r.description && <p className="mt-2 text-sm text-muted-foreground">{r.description}</p>}
                  </div>
                  <div className="shrink-0">
                    <ReviewButtons
                      onApprove={async () => { await reviewFriendRequest(r.id, 'approve') }}
                      onReject={async () => { await reviewFriendRequest(r.id, 'reject') }}
                      onDelete={async () => { await deleteFriendRequest(r.id) }}
                    />
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )
      ) : (
        friends.length === 0 ? (
          <p className="py-12 text-center text-muted-foreground">暂无友邻</p>
        ) : (
          <ul className="space-y-2">
            {friends.map((f) => (
              <li key={f.id} className="flex items-center justify-between gap-4 rounded-lg border border-border p-3">
                <div className="flex min-w-0 items-center gap-3">
                  {f.avatar ? (
                    <Image
                      src={f.avatar}
                      alt={f.name}
                      width={36}
                      height={36}
                      unoptimized
                      className="size-9 rounded-full object-cover"
                    />
                  ) : (
                    <div className="flex size-9 items-center justify-center rounded-full bg-muted text-sm">{f.name.slice(0, 1)}</div>
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{f.name}</span>
                      {!f.isVisible && <span className="rounded bg-muted px-1.5 text-xs text-muted-foreground">已隐藏</span>}
                    </div>
                    <a href={f.url} target="_blank" rel="noopener noreferrer" className="truncate text-xs text-muted-foreground hover:underline">
                      {f.url}
                    </a>
                  </div>
                </div>
                <form action={async () => { 'use server'; await toggleFriendVisibility(f.id, f.isVisible) }}>
                  <button type="submit" className="rounded border border-border px-2 py-1 text-xs transition hover:bg-muted">
                    {f.isVisible ? '隐藏' : '显示'}
                  </button>
                </form>
                <form action={async () => { 'use server'; await deleteFriend(f.id) }}>
                  <button type="submit" className="rounded border border-border px-2 py-1 text-xs text-destructive transition hover:bg-destructive/10">
                    删除
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )
      )}
    </div>
  )
}
