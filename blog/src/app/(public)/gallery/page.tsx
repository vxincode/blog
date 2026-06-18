import Link from 'next/link'
import Image from 'next/image'
import { getAlbums } from '@/lib/db/queries/albums'
import { formatDate } from '@/lib/utils'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: '相册', description: '摄影作品与相册合集。' }
export const revalidate = 3600

export default async function GalleryPage() {
  const { items: albums } = await getAlbums(1, 24)

  return (
    <div>
      <h1 className="mb-8 font-serif text-3xl font-semibold">相册</h1>
      {albums.length === 0 ? (
        <p className="text-muted-foreground">还没有相册。</p>
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {albums.map((a) => (
            <li key={a.id}>
              <Link href={`/gallery/${a.id}`} className="group block overflow-hidden rounded-lg border border-border transition-colors hover:border-primary">
                {a.cover ? (
                  <div className="relative aspect-[4/3] overflow-hidden bg-muted">
                    <Image
                      src={a.cover.thumbnailUrl ?? a.cover.url}
                      alt={a.title}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                ) : (
                  <div className="flex aspect-[4/3] items-center justify-center bg-muted text-sm text-muted-foreground">
                    暂无图片
                  </div>
                )}
                <div className="p-3">
                  <h2 className="font-medium">{a.title}</h2>
                  <p className="mt-0.5 text-xs text-muted-foreground">{a.photoCount} 张 · {a.publishedAt ? formatDate(a.publishedAt) : ''}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
