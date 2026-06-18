import { db } from '@/lib/db'
import { albums, photos } from '@/lib/db/schema'
import { eq, asc, desc, sql } from 'drizzle-orm'
import { cache } from '@/lib/cache'

export type Album = typeof albums.$inferSelect
export type Photo = typeof photos.$inferSelect

// drizzle 不支持直接 order by column with nulls，封装一下
function desc_publishedAt(table: typeof albums) {
  return sql`${table.publishedAt} desc nulls last`
}

/** 已发布相册列表（含封面、照片数） */
export async function getAlbums(page = 1, pageSize = 12) {
  return cache(
    `albums:${page}:${pageSize}`,
    ['gallery'],
    async () => {
      const items = await db
        .select({
          id: albums.id,
          title: albums.title,
          description: albums.description,
          coverPhotoId: albums.coverPhotoId,
          status: albums.status,
          publishedAt: albums.publishedAt,
          createdAt: albums.createdAt,
          photoCount: sql<number>`(select count(*) from ${photos} where ${photos.albumId} = ${albums.id})::int`,
        })
        .from(albums)
        .where(eq(albums.status, 'published'))
        .orderBy(desc_publishedAt(albums))
        .limit(pageSize)
        .offset((page - 1) * pageSize)

      // 取每个相册的封面照片 URL
      const withCover = await Promise.all(
        items.map(async (a) => {
          let cover: { url: string; thumbnailUrl: string | null } | null = null
          if (a.coverPhotoId) {
            const [p] = await db
              .select({ url: photos.url, thumbnailUrl: photos.thumbnailUrl })
              .from(photos)
              .where(eq(photos.id, a.coverPhotoId))
              .limit(1)
            if (p) cover = p
          } else {
            const [p] = await db
              .select({ url: photos.url, thumbnailUrl: photos.thumbnailUrl })
              .from(photos)
              .where(eq(photos.albumId, a.id))
              .orderBy(asc(photos.sortOrder))
              .limit(1)
            if (p) cover = p
          }
          return { ...a, cover }
        }),
      )

      const [countRow] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(albums)
        .where(eq(albums.status, 'published'))

      return {
        items: withCover,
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

/** 相册详情（含全部照片） */
export async function getAlbumById(id: string) {
  return cache(
    `album:${id}`,
    ['gallery'],
    async () => {
      const [album] = await db.select().from(albums).where(eq(albums.id, id)).limit(1)
      if (!album) return null

      const allPhotos = await db
        .select()
        .from(photos)
        .where(eq(photos.albumId, id))
        .orderBy(asc(photos.sortOrder))

      return { ...album, photos: allPhotos }
    },
  )
}

/** 后台：全部相册（含草稿） */
export async function getAdminAlbums() {
  return db.select().from(albums).orderBy(desc(albums.createdAt))
}
