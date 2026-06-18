import Link from 'next/link'
import { getAdminAlbums } from '@/lib/db/queries/albums'
import { formatDate } from '@/lib/utils'
import { db } from '@/lib/db'
import { photos } from '@/lib/db/schema'
import { eq, sql } from 'drizzle-orm'
import { DeleteAlbumButton } from './delete-button'
import { FlashToast } from '@/components/flash-toast'

export const metadata = { title: '相册管理' }

export default async function AdminGalleryPage() {
  const allAlbums = await getAdminAlbums()

  // 批量取每个相册的照片数
  const photoCounts = await db
    .select({ albumId: photos.albumId, count: sql<number>`count(*)::int` })
    .from(photos)
    .groupBy(photos.albumId)
  const countMap = new Map(photoCounts.map((r) => [r.albumId, r.count]))

  return (
    <div>
      <FlashToast />
      <div className="mb-6 flex items-center justify-between">
        <h1 className="font-serif text-2xl font-semibold">相册</h1>
        <Link
          href="/admin/gallery/new"
          className="rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground transition hover:opacity-90"
        >
          新建相册
        </Link>
      </div>

      {allAlbums.length === 0 ? (
        <p className="text-muted-foreground">还没有相册。</p>
      ) : (
        <div className="overflow-hidden rounded-lg border border-border">
          <table className="w-full text-sm">
            <thead className="border-b border-border bg-muted/50">
              <tr>
                <th className="px-4 py-3 text-left font-medium">标题</th>
                <th className="px-4 py-3 text-left font-medium">状态</th>
                <th className="hidden px-4 py-3 text-left font-medium sm:table-cell">照片数</th>
                <th className="hidden px-4 py-3 text-left font-medium sm:table-cell">日期</th>
                <th className="px-4 py-3 text-right font-medium">操作</th>
              </tr>
            </thead>
            <tbody>
              {allAlbums.map((a) => (
                <tr key={a.id} className="border-b border-border last:border-0">
                  <td className="px-4 py-3 font-medium">{a.title}</td>
                  <td className="px-4 py-3">
                    <span className={`rounded px-2 py-0.5 text-xs ${a.status === 'published' ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'}`}>
                      {a.status === 'published' ? '已发布' : '草稿'}
                    </span>
                  </td>
                  <td className="hidden px-4 py-3 text-muted-foreground sm:table-cell">{countMap.get(a.id) ?? 0}</td>
                  <td className="hidden px-4 py-3 font-mono text-xs text-muted-foreground sm:table-cell">{formatDate(a.createdAt)}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <Link href={`/admin/gallery/${a.id}`} className="rounded border border-border px-2 py-1 text-xs transition hover:bg-muted">
                        管理
                      </Link>
                      <DeleteAlbumButton id={a.id} title={a.title} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
