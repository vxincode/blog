import { getGuestbookMessages } from '@/lib/db/queries/guestbook'
import { GuestbookForm } from './guestbook-form'
import { formatDate } from '@/lib/utils'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: '留言', description: '留言板，欢迎留下你的想法与反馈。' }
export const revalidate = 60

export default async function GuestbookPage() {
  // DB 读取失败时降级为空列表，避免整页崩溃
  const result = await getGuestbookMessages(1, 50).catch(() => null)
  const messages = result?.items ?? []

  return (
    <div className="space-y-8">
      <h1 className="font-serif text-3xl font-semibold">留言</h1>

      {/* 提交表单 */}
      <div className="mb-12 w-full">
        <GuestbookForm />
      </div>

      {/* 留言列表 */}
      {messages.length === 0 ? (
        <p className="text-muted-foreground">还没有留言，来抢沙发吧。</p>
      ) : (
        <ul className="space-y-4">
          {messages.map((m) => (
            <li key={m.id} className="rounded-lg border border-border p-4">
              <div className="flex items-center gap-3">
                <div className="flex size-9 items-center justify-center rounded-full bg-primary/10 text-sm font-medium text-primary">
                  {m.nickname.slice(0, 1)}
                </div>
                <div>
                  <p className="font-medium">{m.nickname}</p>
                  <time className="font-mono text-xs text-muted-foreground">
                    {formatDate(m.createdAt)}
                  </time>
                </div>
              </div>
              <p className="mt-3 whitespace-pre-wrap text-sm">{m.content}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
