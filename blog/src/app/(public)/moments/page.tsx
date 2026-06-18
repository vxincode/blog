import Image from 'next/image'
import { getMoments } from '@/lib/db/queries/moments'
import { formatDateTime } from '@/lib/utils'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: '瞬间', description: '记录生活的瞬间与短想法。' }
export const revalidate = 600

export default async function MomentsPage() {
  const { items: moments } = await getMoments(1, 50)

  return (
    <div>
      <h1 className="mb-8 font-serif text-3xl font-semibold">瞬间</h1>

      {moments.length === 0 ? (
        <p className="text-muted-foreground">还没有记录任何瞬间。</p>
      ) : (
        <ul className="space-y-6">
          {moments.map((m) => {
            const images = (m.images as string[] | null) ?? []
            return (
              <li key={m.id} className="relative border-l-2 border-border pl-5">
                {/* 时间线圆点 */}
                <span className="absolute -left-[5px] top-2 size-2 rounded-full bg-primary" />
                <time className="font-mono text-xs text-muted-foreground">
                  {formatDateTime(m.publishedAt)}
                </time>
                {m.mood && (
                  <span className="ml-2 rounded bg-primary/10 px-1.5 py-0.5 text-xs text-primary">
                    {m.mood}
                  </span>
                )}
                <p className="mt-2 whitespace-pre-wrap text-[15px] leading-relaxed">{m.content}</p>
                {images.length > 0 && (
                  <div className={`mt-3 grid gap-1.5 ${gridClass(images.length)}`}>
                    {images.map((url, i) => (
                      <div key={i} className="relative aspect-square w-full overflow-hidden rounded-md border border-border">
                        <Image
                          src={url}
                          alt={`配图 ${i + 1}`}
                          fill
                          sizes="(max-width: 768px) 33vw, 20vw"
                          className="object-cover"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}

/** 根据图片数量决定网格列数（仿朋友圈/微博九宫格） */
function gridClass(count: number): string {
  if (count === 1) return 'grid-cols-1 max-w-xs'
  if (count === 2 || count === 4) return 'grid-cols-2 max-w-sm'
  return 'grid-cols-3 max-w-md'
}
