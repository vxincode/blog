'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { db } from '@/lib/db'
import { navItems } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { requireAdmin } from '@/lib/auth'
import { invalidate } from '@/lib/cache'

const navItemSchema = z
  .object({
    label: z.string().min(1, '名称不能为空').max(50),
    type: z.enum(['page', 'custom']),
    // type=custom 时必填；type=page 时忽略
    href: z.string().max(255).optional().or(z.literal('')),
    // type=page 时必填
    pageId: z.string().uuid().optional().or(z.literal('')),
    isVisible: z.enum(['on', '']).optional(),
    openInNewTab: z.enum(['on', '']).optional(),
    sortOrder: z.coerce.number().int().min(0).default(0),
  })
  .refine((d) => (d.type === 'custom' ? !!d.href : true), {
    message: '自定义链接必须填写 URL',
    path: ['href'],
  })
  .refine((d) => (d.type === 'page' ? !!d.pageId : true), {
    message: '请选择关联的页面',
    path: ['pageId'],
  })

export async function createNavItem(formData: FormData) {
  await requireAdmin()
  const parsed = navItemSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { error: parsed.error.flatten().fieldErrors }
  const d = parsed.data

  await db.insert(navItems).values({
    label: d.label,
    type: d.type,
    href: d.type === 'custom' ? d.href : null,
    pageId: d.type === 'page' ? d.pageId! : null,
    isVisible: d.isVisible === 'on',
    openInNewTab: d.openInNewTab === 'on',
    sortOrder: d.sortOrder,
  })
  revalidatePath('/', 'layout')
  await invalidate('nav')
  redirect('/admin/navigation')
}

export async function updateNavItem(id: string, formData: FormData) {
  await requireAdmin()
  const parsed = navItemSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { error: parsed.error.flatten().fieldErrors }
  const d = parsed.data

  await db
    .update(navItems)
    .set({
      label: d.label,
      type: d.type,
      href: d.type === 'custom' ? d.href : null,
      pageId: d.type === 'page' ? d.pageId! : null,
      isVisible: d.isVisible === 'on',
      openInNewTab: d.openInNewTab === 'on',
      sortOrder: d.sortOrder,
      updatedAt: new Date(),
    })
    .where(eq(navItems.id, id))
  revalidatePath('/', 'layout')
  await invalidate('nav')
  redirect('/admin/navigation')
}

export async function deleteNavItem(id: string) {
  await requireAdmin()
  await db.delete(navItems).where(eq(navItems.id, id))
  revalidatePath('/', 'layout')
  await invalidate('nav')
  redirect('/admin/navigation')
}
