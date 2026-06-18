import { db } from '@/lib/db'
import {
  posts,
  categories,
  tags,
  postCategories,
  postTags,
} from '@/lib/db/schema'
import { desc, eq, and, sql, ne, lt, gt } from 'drizzle-orm'
import { cache } from '@/lib/cache'

export type Post = typeof posts.$inferSelect

/** 计算阅读时长（分钟），中文按 400 字/分钟 */
export function calcReadingTime(content: string): number {
  // 内容可能是 HTML（wangEditor）或 Markdown，统一折算为纯文本字数估算
  const text = content
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, '')
  return Math.max(1, Math.ceil(text.length / 400))
}

/** 已发布日记列表（分页） */
export async function getPublishedPosts(page = 1, pageSize = 10) {
  return cache(
    `posts:list:${page}:${pageSize}`,
    ['posts'],
    async () => {
      const items = await db
        .select()
        .from(posts)
        .where(eq(posts.status, 'published'))
        .orderBy(desc(posts.isPinned), desc(posts.publishedAt))
        .limit(pageSize)
        .offset((page - 1) * pageSize)

      const [countRow] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(posts)
        .where(eq(posts.status, 'published'))

      return {
        items,
        pagination: {
          page,
          pageSize,
          total: countRow?.count ?? 0,
          totalPages: Math.ceil((countRow?.count ?? 0) / pageSize),
        },
      }
    },
  )
}

/** 按 slug 查详情（含分类标签、上下篇） */
export async function getPostBySlug(slug: string) {
  return cache(
    `posts:by-slug:${slug}`,
    ['posts'],
    async () => {
      const [post] = await db.select().from(posts).where(eq(posts.slug, slug)).limit(1)
      if (!post) return null
      // 草稿没有 publishedAt，无法计算上下篇；当前文章若是草稿，直接返回空导航
      // （前台对未发布文章 notFound，但显式判断比非空断言更安全，避免被其他调用方复用时出错）
      if (!post.publishedAt) {
        return { ...post, categories: [], tags: [], prev: null, next: null }
      }

      const cats = await db
        .select({ category: categories })
        .from(postCategories)
        .innerJoin(categories, eq(postCategories.categoryId, categories.id))
        .where(eq(postCategories.postId, post.id))

      const tgs = await db
        .select({ tag: tags })
        .from(postTags)
        .innerJoin(tags, eq(postTags.tagId, tags.id))
        .where(eq(postTags.postId, post.id))

      // 上一篇（更早发布）
      const [prev] = await db
        .select({ id: posts.id, title: posts.title, slug: posts.slug })
        .from(posts)
        .where(and(eq(posts.status, 'published'), ne(posts.id, post.id), lt(posts.publishedAt, post.publishedAt)))
        .orderBy(desc(posts.publishedAt))
        .limit(1)

      // 下一篇（更晚发布）
      const [next] = await db
        .select({ id: posts.id, title: posts.title, slug: posts.slug })
        .from(posts)
        .where(and(eq(posts.status, 'published'), ne(posts.id, post.id), gt(posts.publishedAt, post.publishedAt)))
        .orderBy(posts.publishedAt)
        .limit(1)

      return {
        ...post,
        categories: cats.map((c) => c.category),
        tags: tgs.map((t) => t.tag),
        prev: prev ?? null,
        next: next ?? null,
      }
    },
  )
}

/** 归档：按年月分组 */
export async function getArchive() {
  return cache(
    'posts:archive',
    ['posts', 'archive'],
    async () => {
      const all = await db
        .select({
          id: posts.id,
          title: posts.title,
          slug: posts.slug,
          publishedAt: posts.publishedAt,
        })
        .from(posts)
        .where(eq(posts.status, 'published'))
        .orderBy(desc(posts.publishedAt))

      const groups = new Map<string, { year: number; months: Map<number, typeof all> }>()
      for (const p of all) {
        const d = p.publishedAt
        if (!d) continue
        const year = d.getFullYear()
        const month = d.getMonth() + 1
        const yk = String(year)
        if (!groups.has(yk)) groups.set(yk, { year, months: new Map() })
        const yg = groups.get(yk)!
        if (!yg.months.has(month)) yg.months.set(month, [])
        yg.months.get(month)!.push(p)
      }

      return [...groups.values()]
        .sort((a, b) => b.year - a.year)
        .map((g) => ({
          year: g.year,
          months: [...g.months.entries()]
            .sort((a, b) => b[0] - a[0])
            .map(([month, items]) => ({ month, count: items.length, posts: items })),
        }))
    },
  )
}

/** 浏览量 +1 */
export async function incrementViewCount(id: string) {
  await db
    .update(posts)
    .set({ viewCount: sql`${posts.viewCount} + 1` })
    .where(eq(posts.id, id))
}

/** 轻量存在性检查：文章是否已发布（浏览量计数前校验，防盲打） */
export async function isPostPublished(id: string): Promise<boolean> {
  const [row] = await db
    .select({ one: sql<number>`1` })
    .from(posts)
    .where(and(eq(posts.id, id), eq(posts.status, 'published')))
    .limit(1)
  return !!row
}

/** 后台：全部日记（含草稿/归档） */
export async function getAdminPosts() {
  return db
    .select({
      id: posts.id,
      title: posts.title,
      slug: posts.slug,
      status: posts.status,
      isPinned: posts.isPinned,
      viewCount: posts.viewCount,
      publishedAt: posts.publishedAt,
      createdAt: posts.createdAt,
    })
    .from(posts)
    .orderBy(desc(posts.createdAt))
}

/** 后台：按 id 查（含草稿） */
export async function getPostById(id: string) {
  const [post] = await db.select().from(posts).where(eq(posts.id, id)).limit(1)
  return post ?? null
}
