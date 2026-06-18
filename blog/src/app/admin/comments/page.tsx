import Link from 'next/link'
import { getAdminComments } from '@/lib/db/queries/comments'
import { formatDate } from '@/lib/utils'
import { CommentReviewButtons } from './review-buttons'

export const metadata = { title: '评论管理' }

const TABS = [
  { key: 'pending', label: '待审核' },
  { key: 'approved', label: '已通过' },
  { key: 'rejected', label: '已驳回' },
] as const

export default async function AdminCommentsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>
}) {
  const { tab } = await searchParams
  const currentTab = (tab as 'pending' | 'approved' | 'rejected') ?? 'pending'
  const comments = await getAdminComments(currentTab)

  return (
    <div>
      <h1 className="mb-6 font-serif text-2xl font-semibold">评论管理</h1>

      {/* Tab 切换 */}
      <div className="mb-6 flex gap-1 border-b border-border">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={`/admin/comments?tab=${t.key}`}
            className={`-mb-px border-b-2 px-4 py-2 text-sm transition-colors ${
              currentTab === t.key
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            {t.label}
          </Link>
        ))}
      </div>

      {comments.length === 0 ? (
        <p className="py-12 text-center text-muted-foreground">暂无评论</p>
      ) : (
        <ul className="space-y-3">
          {comments.map((c) => (
            <li key={c.id} className="rounded-lg border border-border p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                    <span className="font-medium">{c.nickname}</span>
                    {c.isAdmin && (
                      <span className="rounded bg-primary px-1.5 py-0.5 text-[10px] font-medium text-primary-foreground">
                        博主
                      </span>
                    )}
                    {c.email && <span className="text-xs text-muted-foreground">{c.email}</span>}
                    <time className="font-mono text-xs text-muted-foreground">{formatDate(c.createdAt)}</time>
                  </div>
                  {/* 所属文章 */}
                  {c.postSlug ? (
                    <Link
                      href={`/articles/${c.postSlug}`}
                      className="mt-1 inline-block text-xs text-muted-foreground transition-colors hover:text-foreground"
                    >
                      《{c.postTitle}》
                    </Link>
                  ) : (
                    <span className="mt-1 inline-block text-xs text-muted-foreground">《{c.postTitle}》</span>
                  )}
                  <p className="mt-2 whitespace-pre-wrap text-sm">{c.content}</p>
                </div>
                <div className="shrink-0">
                  <CommentReviewButtons commentId={c.id} />
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
