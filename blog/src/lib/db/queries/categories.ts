import { db } from '@/lib/db'
import { categories, posts, postCategories } from '@/lib/db/schema'
import { eq, sql, desc } from 'drizzle-orm'

export type Category = typeof categories.$inferSelect

export async function getCategories() {
  const rows = await db
    .select({
      id: categories.id,
      name: categories.name,
      slug: categories.slug,
      description: categories.description,
      createdAt: categories.createdAt,
      count: sql<number>`(select count(*) from ${postCategories} where ${postCategories.categoryId} = ${categories.id})::int`,
    })
    .from(categories)
    .orderBy(desc(categories.createdAt))
  // 仅统计已发布日记数
  return rows
}

export async function getCategoryBySlug(slug: string) {
  const [row] = await db.select().from(categories).where(eq(categories.slug, slug)).limit(1)
  return row ?? null
}
