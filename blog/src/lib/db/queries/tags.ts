import { db } from '@/lib/db'
import { tags, postTags } from '@/lib/db/schema'
import { sql, desc } from 'drizzle-orm'

export type Tag = typeof tags.$inferSelect

export async function getTags() {
  return db
    .select({
      id: tags.id,
      name: tags.name,
      slug: tags.slug,
      count: sql<number>`(select count(*) from ${postTags} where ${postTags.tagId} = ${tags.id})::int`,
    })
    .from(tags)
    .orderBy(desc(tags.name))
}
