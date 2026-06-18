import { db } from '@/lib/db'
import { siteSettings } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'
import { cache } from '@/lib/cache'

export type SiteSettings = typeof siteSettings.$inferSelect

/** 获取站点设置（单行表 id=1） */
export async function getSiteSettings() {
  return cache('settings', ['settings'], async () => {
    const [row] = await db.select().from(siteSettings).where(eq(siteSettings.id, 1)).limit(1)
    return row ?? null
  })
}
