import type { MetadataRoute } from 'next'
import { getPublishedPosts } from '@/lib/db/queries/posts'
import { getAlbums } from '@/lib/db/queries/albums'
import { getPublishedPages } from '@/lib/db/queries/pages'

export const dynamic = 'force-dynamic'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.APP_URL ?? 'http://localhost:3000'
  const now = new Date()

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${base}/`, lastModified: now, changeFrequency: 'daily', priority: 1.0 },
    { url: `${base}/articles`, lastModified: now, changeFrequency: 'daily', priority: 0.9 },
    { url: `${base}/moments`, lastModified: now, changeFrequency: 'daily', priority: 0.7 },
    { url: `${base}/gallery`, lastModified: now, changeFrequency: 'weekly', priority: 0.7 },
    { url: `${base}/archive`, lastModified: now, changeFrequency: 'weekly', priority: 0.6 },
    { url: `${base}/friends`, lastModified: now, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${base}/guestbook`, lastModified: now, changeFrequency: 'daily', priority: 0.6 },
    { url: `${base}/about`, lastModified: now, changeFrequency: 'monthly', priority: 0.5 },
  ]

  const [posts, albums, publishedPages] = await Promise.all([
    getPublishedPosts(1, 5000),
    getAlbums(1, 500),
    getPublishedPages(),
  ])

  const postRoutes: MetadataRoute.Sitemap = posts.items.map((p) => ({
    url: `${base}/articles/${p.slug}`,
    lastModified: p.updatedAt,
    changeFrequency: 'monthly',
    priority: 0.8,
  }))

  const albumRoutes: MetadataRoute.Sitemap = albums.items.map((a) => ({
    url: `${base}/gallery/${a.id}`,
    lastModified: a.createdAt,
    changeFrequency: 'monthly',
    priority: 0.6,
  }))

  // 已发布的自定义页面（about 已在 staticRoutes，跳过避免重复）
  const pageRoutes: MetadataRoute.Sitemap = publishedPages
    .filter((p) => p.slug !== 'about')
    .map((p) => ({
      url: `${base}/${p.slug}`,
      lastModified: p.updatedAt,
      changeFrequency: 'monthly',
      priority: 0.5,
    }))

  return [...staticRoutes, ...postRoutes, ...albumRoutes, ...pageRoutes]
}
