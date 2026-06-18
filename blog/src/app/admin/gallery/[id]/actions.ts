'use server'

import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db'
import { photos } from '@/lib/db/schema'
import { sql } from 'drizzle-orm'
import { requireAdmin } from '@/lib/auth'
import { processUpload, UploadError } from '@/lib/upload'

/** 单张照片上传：处理图片 + 写入数据库 */
export async function addPhoto(albumId: string, file: File) {
  await requireAdmin()
  const result = await processUpload(file)

  // 取当前相册最大 sortOrder + 1
  const [maxRow] = await db
    .select({ max: sql<number>`coalesce(max(${photos.sortOrder}), 0)::int` })
    .from(photos)
    .where(sql`${photos.albumId} = ${albumId}`)

  await db.insert(photos).values({
    albumId,
    url: result.url,
    thumbnailUrl: result.thumbUrl,
    width: result.width,
    height: result.height,
    sortOrder: (maxRow?.max ?? 0) + 1,
  })

  revalidatePath(`/admin/gallery/${albumId}`)
  revalidatePath('/gallery')
}
