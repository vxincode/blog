'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { db } from '@/lib/db'
import { categories, tags } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { requireAdmin } from '@/lib/auth'
import { makeSlug } from '@/lib/slug'

const categorySchema = z.object({
  name: z.string().min(1, '名称不能为空').max(50),
  slug: z.string().optional().or(z.literal('')),
  description: z.string().max(200).optional().or(z.literal('')),
})

const tagSchema = z.object({
  name: z.string().min(1, '名称不能为空').max(50),
  slug: z.string().optional().or(z.literal('')),
})

// ==================== 分类 ====================

export async function createCategory(formData: FormData) {
  await requireAdmin()
  const parsed = categorySchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { error: parsed.error.flatten().fieldErrors }
  const d = parsed.data
  const slug = d.slug ? makeSlug(d.slug) : makeSlug(d.name)
  const [created] = await db
    .insert(categories)
    .values({
      name: d.name,
      slug,
      description: d.description || null,
    })
    .onConflictDoNothing({ target: categories.slug })
    .returning({ id: categories.id })
  if (!created) {
    return { error: { slug: ['该路径已被占用，请更换名称或路径'] } }
  }
  revalidatePath('/admin/categories')
  redirect('/admin/categories')
}

export async function deleteCategory(id: string) {
  await requireAdmin()
  await db.delete(categories).where(eq(categories.id, id))
  revalidatePath('/admin/categories')
  redirect('/admin/categories')
}

// ==================== 标签 ====================

export async function createTag(formData: FormData) {
  await requireAdmin()
  const parsed = tagSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { error: parsed.error.flatten().fieldErrors }
  const d = parsed.data
  const slug = d.slug ? makeSlug(d.slug) : makeSlug(d.name)
  const [created] = await db
    .insert(tags)
    .values({
      name: d.name,
      slug,
    })
    .onConflictDoNothing({ target: tags.slug })
    .returning({ id: tags.id })
  if (!created) {
    return { error: { slug: ['该路径已被占用，请更换名称或路径'] } }
  }
  revalidatePath('/admin/categories')
  redirect('/admin/categories')
}

export async function deleteTag(id: string) {
  await requireAdmin()
  await db.delete(tags).where(eq(tags.id, id))
  revalidatePath('/admin/categories')
  redirect('/admin/categories')
}
