'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { db } from '@/lib/db'
import { posts } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { requireAdmin } from '@/lib/auth'
import { excerptFromRichContent } from '@/lib/render'
import { setFlash } from '@/lib/flash'
import { invalidate } from '@/lib/cache'
import { safeUrl } from '@/lib/validators/auth'

const postSchema = z.object({
  title: z.string().min(1, '标题不能为空').max(200),
  slug: z.string().min(1).max(200).regex(/^[a-z0-9-]+$/, 'slug 只能包含小写字母、数字、连字符'),
  content: z.string().min(1, '内容不能为空'),
  excerpt: z.string().max(300).optional().or(z.literal('')),
  coverImage: safeUrl.optional(),
  status: z.enum(['draft', 'published']),
  isPinned: z.enum(['on', '']).optional(),
  seoTitle: z.string().max(200).optional().or(z.literal('')),
  seoDescription: z.string().max(300).optional().or(z.literal('')),
})

export async function createPost(formData: FormData) {
  await requireAdmin()
  const parsed = postSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) {
    return { error: parsed.error.flatten().fieldErrors }
  }
  const d = parsed.data
  const now = new Date()
  const [created] = await db
    .insert(posts)
    .values({
      title: d.title,
      slug: d.slug,
      content: d.content,
      excerpt: d.excerpt || excerptFromRichContent(d.content),
      coverImage: d.coverImage || null,
      status: d.status,
      isPinned: d.isPinned === 'on',
      seoTitle: d.seoTitle || null,
      seoDescription: d.seoDescription || null,
      publishedAt: d.status === 'published' ? now : null,
    })
    .onConflictDoNothing({ target: posts.slug })
    .returning({ id: posts.id })
  if (!created) {
    return { error: { slug: ['该 slug 已被占用，请更换'] } }
  }
  revalidatePath('/')
  revalidatePath('/articles')
  revalidatePath('/archive')
  await invalidate('posts', 'archive')
  await setFlash(d.status === 'published' ? '文章已发布' : '草稿已创建', 'success')
  redirect('/admin/posts')
}

export async function updatePost(id: string, formData: FormData) {
  await requireAdmin()
  const parsed = postSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) {
    return { error: parsed.error.flatten().fieldErrors }
  }
  const d = parsed.data
  const [existing] = await db.select().from(posts).where(eq(posts.id, id)).limit(1)
  if (!existing) {
    return { error: { title: ['文章不存在或已被删除'] } }
  }
  // slug 变更时，检查新 slug 是否被其他文章占用（唯一约束直接 update 会抛 500）
  if (existing.slug !== d.slug) {
    const [clash] = await db.select({ id: posts.id }).from(posts).where(eq(posts.slug, d.slug)).limit(1)
    if (clash) {
      return { error: { slug: ['该 slug 已被占用，请更换'] } }
    }
  }
  const now = new Date()
  const wasDraft = existing.status !== 'published'
  await db
    .update(posts)
    .set({
      title: d.title,
      slug: d.slug,
      content: d.content,
      excerpt: d.excerpt || excerptFromRichContent(d.content),
      coverImage: d.coverImage || null,
      status: d.status,
      isPinned: d.isPinned === 'on',
      seoTitle: d.seoTitle || null,
      seoDescription: d.seoDescription || null,
      publishedAt: d.status === 'published' ? (wasDraft ? now : existing.publishedAt ?? now) : null,
      updatedAt: now,
    })
    .where(eq(posts.id, id))
  revalidatePath('/')
  revalidatePath('/articles')
  revalidatePath('/archive')
  revalidatePath(`/articles/${d.slug}`)
  // slug 变更时，旧路径也要失效，避免路由缓存残留指向旧地址
  if (existing.slug !== d.slug) {
    revalidatePath(`/articles/${existing.slug}`)
  }
  await invalidate('posts', 'archive')
  await setFlash(d.status === 'published' ? '文章已更新并发布' : '文章已保存', 'success')
  redirect('/admin/posts')
}

export async function deletePost(id: string) {
  await requireAdmin()
  await db.delete(posts).where(eq(posts.id, id))
  revalidatePath('/')
  revalidatePath('/articles')
  revalidatePath('/archive')
  await invalidate('posts', 'archive')
  redirect('/admin/posts')
}
