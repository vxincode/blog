import { notFound } from 'next/navigation'
import Link from 'next/link'
import { getAlbumById } from '@/lib/db/queries/albums'
import { AlbumForm } from '../album-form'
import { PhotoUploader } from './photo-uploader'
import { PhotoItem } from './photo-item'
import { deletePhoto } from '@/lib/actions/gallery'
import { FlashToast } from '@/components/flash-toast'

export const metadata = { title: '编辑相册' }

export default async function EditAlbumPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const album = await getAlbumById(id)
  if (!album) notFound()

  async function deletePhotoAction(photoId: string) {
    'use server'
    await deletePhoto(photoId, id)
  }

  return (
    <div className="space-y-10">
      <FlashToast />
      <div>
        <Link href="/admin/gallery" className="text-sm text-muted-foreground hover:text-foreground">
          ← 返回相册列表
        </Link>
        <h1 className="mt-2 font-serif text-2xl font-semibold">编辑相册</h1>
      </div>

      {/* 相册信息 */}
      <section className="mx-auto max-w-xl">
        <AlbumForm
          mode="edit"
          albumId={album.id}
          initial={{
            title: album.title,
            description: album.description ?? '',
            status: album.status === 'archived' ? 'draft' : album.status,
          }}
        />
      </section>

      {/* 照片上传 */}
      <section>
        <h2 className="mb-4 text-lg font-medium">上传照片</h2>
        <PhotoUploader albumId={album.id} />
      </section>

      {/* 已有照片 */}
      <section>
        <h2 className="mb-4 text-lg font-medium">照片（{album.photos.length}）</h2>
        {album.photos.length === 0 ? (
          <p className="text-sm text-muted-foreground">还没有照片。</p>
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {album.photos.map((p) => (
              <PhotoItem
                key={p.id}
                photo={p}
                onDelete={deletePhotoAction}
              />
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
