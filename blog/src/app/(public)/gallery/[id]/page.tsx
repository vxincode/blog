import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getAlbumById } from '@/lib/db/queries/albums'
import { formatDate } from '@/lib/utils'
import type { Metadata } from 'next'

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params
  const album = await getAlbumById(id)
  if (!album || album.status !== 'published') return {}
  return {
    title: album.title,
    description: album.description ?? undefined,
    openGraph: { title: album.title, description: album.description ?? undefined, type: 'website' },
  }
}

export default async function AlbumDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const album = await getAlbumById(id)

  if (!album || album.status !== 'published') {
    notFound()
  }

  return (
    <div className="space-y-8">
      {/* 相册头部 */}
      <header>
        <Link href="/gallery" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
          ← 返回相册
        </Link>
        <h1 className="mt-4 font-serif text-3xl font-semibold sm:text-4xl">{album.title}</h1>
        {album.description && (
          <p className="mt-2 text-muted-foreground">{album.description}</p>
        )}
        <p className="mt-3 font-mono text-sm text-muted-foreground">
          {album.photos.length} 张照片
          {album.publishedAt && <> · {formatDate(album.publishedAt)}</>}
        </p>
      </header>

      {/* 照片网格 */}
      {album.photos.length === 0 ? (
        <p className="py-12 text-center text-muted-foreground">暂无照片</p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {album.photos.map((photo) => (
            <a
              key={photo.id}
              href={photo.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group relative aspect-square overflow-hidden rounded-lg bg-muted"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photo.thumbnailUrl ?? photo.url}
                alt={photo.caption ?? album.title}
                className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
                loading="lazy"
              />
            </a>
          ))}
        </div>
      )}
    </div>
  )
}
