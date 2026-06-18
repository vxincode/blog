'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { db } from '@/lib/db'
import { pages } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { requireAdmin } from '@/lib/auth'
import { makeSlug } from '@/lib/slug'
import { invalidate } from '@/lib/cache'

const pageSchema = z.object({
  title: z.string().min(1, '标题不能为空').max(200),
  slug: z.string().min(1).max(200).optional().or(z.literal('')),
  content: z.string().min(1, '内容不能为空'),
  status: z.enum(['draft', 'published']),
})

export async function createPage(formData: FormData) {
  await requireAdmin()
  const parsed = pageSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { error: parsed.error.flatten().fieldErrors }
  const d = parsed.data
  const slug = d.slug ? makeSlug(d.slug) : makeSlug(d.title)
  const [created] = await db
    .insert(pages)
    .values({
      title: d.title,
      slug,
      content: d.content,
      status: d.status,
    })
    .onConflictDoNothing({ target: pages.slug })
    .returning({ id: pages.id })
  if (!created) {
    return { error: { slug: ['该路径已被占用，请更换标题或路径'] } }
  }
  revalidatePath('/', 'layout')
  // 页面发布/删除会改变导航（type=page 项联表取 slug/状态），一并失效导航缓存
  await invalidate('pages', 'nav')
  redirect('/admin/pages')
}

export async function updatePage(id: string, formData: FormData) {
  await requireAdmin()
  const parsed = pageSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { error: parsed.error.flatten().fieldErrors }
  const d = parsed.data
  const [existing] = await db.select().from(pages).where(eq(pages.id, id)).limit(1)
  if (!existing) {
    return { error: { title: ['页面不存在或已被删除'] } }
  }
  const slug = d.slug ? makeSlug(d.slug) : makeSlug(d.title)
  // slug 变更时检查冲突（唯一约束直接 update 会抛 500）
  if (existing.slug !== slug) {
    const [clash] = await db.select({ id: pages.id }).from(pages).where(eq(pages.slug, slug)).limit(1)
    if (clash) {
      return { error: { slug: ['该路径已被占用，请更换'] } }
    }
  }
  await db
    .update(pages)
    .set({
      title: d.title,
      slug,
      content: d.content,
      status: d.status,
      updatedAt: new Date(),
    })
    .where(eq(pages.id, id))
  revalidatePath('/', 'layout')
  // 页面发布/删除会改变导航（type=page 项联表取 slug/状态），一并失效导航缓存
  await invalidate('pages', 'nav')
  redirect('/admin/pages')
}

export async function deletePage(id: string) {
  await requireAdmin()
  await db.delete(pages).where(eq(pages.id, id))
  revalidatePath('/', 'layout')
  // 页面发布/删除会改变导航（type=page 项联表取 slug/状态），一并失效导航缓存
  await invalidate('pages', 'nav')
  redirect('/admin/pages')
}
