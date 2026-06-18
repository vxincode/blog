import Image from 'next/image'
import { getAdminMoments } from '@/lib/db/queries/moments'
import { formatDateTime } from '@/lib/utils'
import { MomentComposer } from './moment-composer'
import { DeleteMomentButton } from './delete-button'
import { FlashToast } from '@/components/flash-toast'

export const metadata = { title: '瞬间管理' }

export default async function AdminMomentsPage() {
  const moments = await getAdminMoments()

  return (
    <div>
      <FlashToast />
      <h1 className="mb-6 font-serif text-2xl font-semibold">瞬间</h1>

      {/* 发布表单 */}
      <MomentComposer />

      {/* 列表 */}
      <h2 className="mb-4 mt-10 text-lg font-medium">已发布（{moments.filter((m) => m.status === 'published').length}）</h2>
      {moments.length === 0 ? (
        <p className="text-muted-foreground">还没有瞬间。</p>
      ) : (
        <ul className="space-y-3">
          {moments.map((m) => {
            const images = (m.images as string[] | null) ?? []
            return (
              <li key={m.id} className="rounded-lg border border-border p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <time className="font-mono text-xs text-muted-foreground">{formatDateTime(m.publishedAt)}</time>
                      {m.mood && <span className="rounded bg-primary/10 px-1.5 text-xs text-primary">{m.mood}</span>}
                      <span className={`rounded px-1.5 text-xs ${m.status === 'published' ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'}`}>
                        {m.status === 'published' ? '已发布' : '草稿'}
                      </span>
                    </div>
                    <p className="mt-2 whitespace-pre-wrap text-sm">{m.content}</p>
                    {images.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {images.map((url, i) => (
                          <Image
                            key={i}
                            src={url}
                            alt=""
                            width={64}
                            height={64}
                            unoptimized
                            className="size-16 rounded border border-border object-cover"
                          />
                        ))}
                      </div>
                    )}
                  </div>
                  <DeleteMomentButton id={m.id} />
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
