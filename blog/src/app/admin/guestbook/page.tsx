import Link from 'next/link'
import { getAdminGuestbookMessages } from '@/lib/db/queries/guestbook'
import { formatDate } from '@/lib/utils'
import { GuestbookReviewButtons } from './review-buttons-client'

export const metadata = { title: '留言管理' }

const TABS = [
  { key: 'pending', label: '待审核' },
  { key: 'approved', label: '已通过' },
  { key: 'rejected', label: '已驳回' },
] as const

export default async function AdminGuestbookPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>
}) {
  const { tab } = await searchParams
  const currentTab = (tab as 'pending' | 'approved' | 'rejected') ?? 'pending'
  const messages = await getAdminGuestbookMessages(currentTab)

  return (
    <div>
      <h1 className="mb-6 font-serif text-2xl font-semibold">留言管理</h1>

      {/* Tab 切换 */}
      <div className="mb-6 flex gap-1 border-b border-border">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={`/admin/guestbook?tab=${t.key}`}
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

      {messages.length === 0 ? (
        <p className="py-12 text-center text-muted-foreground">暂无留言</p>
      ) : (
        <ul className="space-y-3">
          {messages.map((m) => (
            <li key={m.id} className="rounded-lg border border-border p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                    <span className="font-medium">{m.nickname}</span>
                    {m.email && <span className="text-xs text-muted-foreground">{m.email}</span>}
                    <time className="font-mono text-xs text-muted-foreground">{formatDate(m.createdAt)}</time>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap text-sm">{m.content}</p>
                </div>
                <div className="shrink-0">
                  <GuestbookReviewButtons messageId={m.id} />
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
