'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { db } from '@/lib/db'
import { moments } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { requireAdmin } from '@/lib/auth'
import { processUpload, UploadError } from '@/lib/upload'
import { setFlash } from '@/lib/flash'
import { invalidate } from '@/lib/cache'

const MAX_IMAGES = 9

const momentSchema = z.object({
  content: z.string().min(1, '内容不能为空').max(1000, '瞬间不超过 1000 字'),
  mood: z.string().max(50).optional().or(z.literal('')),
  status: z.enum(['draft', 'published']).optional().default('published'),
})

export async function createMoment(formData: FormData) {
  await requireAdmin()

  // 先校验文本字段：避免图片已落盘却因文本校验失败而产生孤儿文件
  const parsed = momentSchema.safeParse({
    content: formData.get('content'),
    mood: formData.get('mood'),
    status: formData.get('status') ?? 'published',
  })
  if (!parsed.success) {
    return { error: parsed.error.flatten().fieldErrors }
  }
  const d = parsed.data

  // 解析图片（多文件，字段名 images[]）
  const images: string[] = []
  const files = formData.getAll('images').filter((f) => f instanceof File) as File[]
  if (files.length > MAX_IMAGES) {
    return { error: { images: [`最多 ${MAX_IMAGES} 张图片`] } }
  }

  for (const file of files) {
    if (file.size === 0) continue
    try {
      const result = await processUpload(file)
      images.push(result.url)
    } catch (e) {
      if (e instanceof UploadError) {
        return { error: { images: [e.message] } }
      }
      return { error: { images: ['图片处理失败'] } }
    }
  }

  await db.insert(moments).values({
    content: d.content,
    images: images.length > 0 ? images : null,
    mood: d.mood || null,
    status: d.status,
  })

  revalidatePath('/moments')
  revalidatePath('/')
  await invalidate('moments')
  await setFlash(d.status === 'published' ? '瞬间已发布' : '瞬间已保存', 'success')
  redirect('/admin/moments')
}

export async function deleteMoment(id: string) {
  await requireAdmin()
  await db.delete(moments).where(eq(moments.id, id))
  revalidatePath('/moments')
  revalidatePath('/')
  await invalidate('moments')
  redirect('/admin/moments')
}
