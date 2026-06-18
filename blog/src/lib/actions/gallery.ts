'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { db } from '@/lib/db'
import { albums, photos } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { requireAdmin } from '@/lib/auth'
import { setFlash } from '@/lib/flash'
import { invalidate } from '@/lib/cache'

const albumSchema = z.object({
  title: z.string().min(1, '标题不能为空').max(200),
  description: z.string().max(500).optional().or(z.literal('')),
  status: z.enum(['draft', 'published']),
})

export async function createAlbum(formData: FormData) {
  await requireAdmin()
  const parsed = albumSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) {
    return { error: parsed.error.flatten().fieldErrors }
  }
  const d = parsed.data
  const now = new Date()
  const [album] = await db
    .insert(albums)
    .values({
      title: d.title,
      description: d.description || null,
      status: d.status,
      publishedAt: d.status === 'published' ? now : null,
    })
    .returning()
  revalidatePath('/gallery')
  await invalidate('gallery')
  await setFlash(d.status === 'published' ? '相册已发布' : '相册已创建', 'success')
  redirect(`/admin/gallery/${album.id}`)
}

export async function updateAlbum(id: string, formData: FormData) {
  await requireAdmin()
  const parsed = albumSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) {
    return { error: parsed.error.flatten().fieldErrors }
  }
  const d = parsed.data
  const [existing] = await db.select().from(albums).where(eq(albums.id, id)).limit(1)
  const wasDraft = existing?.status !== 'published'
  await db
    .update(albums)
    .set({
      title: d.title,
      description: d.description || null,
      status: d.status,
      publishedAt: d.status === 'published' ? (wasDraft ? new Date() : existing?.publishedAt ?? new Date()) : null,
      updatedAt: new Date(),
    })
    .where(eq(albums.id, id))
  revalidatePath('/gallery')
  await invalidate('gallery')
  await setFlash(d.status === 'published' && wasDraft ? '相册已发布' : '相册已保存', 'success')
  redirect('/admin/gallery')
}

export async function deleteAlbum(id: string) {
  await requireAdmin()
  await db.delete(albums).where(eq(albums.id, id))
  revalidatePath('/gallery')
  await invalidate('gallery')
  redirect('/admin/gallery')
}

export async function deletePhoto(photoId: string, albumId: string) {
  await requireAdmin()
  await db.delete(photos).where(eq(photos.id, photoId))
  revalidatePath('/gallery')
  revalidatePath(`/gallery/${albumId}`)
  revalidatePath(`/admin/gallery/${albumId}`)
  await invalidate('gallery')
}
