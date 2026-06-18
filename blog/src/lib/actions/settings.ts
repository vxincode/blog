'use server'

import { revalidatePath } from 'next/cache'
import { db } from '@/lib/db'
import { siteSettings } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { requireAdmin } from '@/lib/auth'
import { invalidate } from '@/lib/cache'

const settingsSchema = z.object({
  siteName: z.string().min(1, '站名不能为空').max(100),
  siteDescription: z.string().max(500).optional().or(z.literal('')),
  authorName: z.string().max(100).optional().or(z.literal('')),
  authorBio: z.string().max(2000).optional().or(z.literal('')),
  authorAvatar: z.string().optional().or(z.literal('')),
  footerText: z.string().max(200).optional().or(z.literal('')),
  seoKeywords: z.string().max(500).optional().or(z.literal('')),
  github: z.string().optional().or(z.literal('')),
  twitter: z.string().optional().or(z.literal('')),
  email: z.string().optional().or(z.literal('')),
  logoUrl: z.string().optional().or(z.literal('')),
})

export async function updateSiteSettings(formData: FormData) {
  await requireAdmin()
  const parsed = settingsSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) {
    return { error: parsed.error.flatten().fieldErrors }
  }
  const d = parsed.data

  const socialLinks: Record<string, string> = {}
  if (d.github) socialLinks.github = d.github
  if (d.twitter) socialLinks.twitter = d.twitter
  if (d.email) socialLinks.email = d.email

  await db
    .insert(siteSettings)
    .values({
      id: 1,
      siteName: d.siteName,
      siteDescription: d.siteDescription || null,
      authorName: d.authorName || null,
      authorBio: d.authorBio || null,
      authorAvatar: d.authorAvatar || null,
      footerText: d.footerText || null,
      seoKeywords: d.seoKeywords || null,
      socialLinks,
      logoUrl: d.logoUrl || null,
    })
    .onConflictDoUpdate({
      target: siteSettings.id,
      set: {
        siteName: d.siteName,
        siteDescription: d.siteDescription || null,
        authorName: d.authorName || null,
        authorBio: d.authorBio || null,
        authorAvatar: d.authorAvatar || null,
        footerText: d.footerText || null,
        seoKeywords: d.seoKeywords || null,
        socialLinks,
        logoUrl: d.logoUrl || null,
        updatedAt: new Date(),
      },
    })

  // 全站失效
  revalidatePath('/', 'layout')
  await invalidate('settings')
}
