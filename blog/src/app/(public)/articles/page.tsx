import Link from 'next/link'
import { getPublishedPosts } from '@/lib/db/queries/posts'
import { calcReadingTime } from '@/lib/db/queries/posts'
import { formatDate } from '@/lib/utils'
import { ChevronLeft, ChevronRight } from 'lucide-react'

export const revalidate = 3600

const PAGE_SIZE = 10

export const metadata = { title: '文章', description: '浏览站点的全部文章。' }

export default async function ArticlesPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>
}) {
  const { page: pageStr } = await searchParams
  const page = Math.max(1, Number(pageStr) || 1)
  const { items: posts, pagination } = await getPublishedPosts(page, PAGE_SIZE)

  return (
    <div>
      <h1 className="mb-8 font-serif text-3xl font-semibold">文章</h1>
      {posts.length === 0 ? (
        <p className="text-muted-foreground">还没有文章。</p>
      ) : (
        <>
          <ul className="space-y-8">
            {posts.map((post) => (
              <li key={post.id} className="border-b border-border pb-6">
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <time className="font-mono">{post.publishedAt ? formatDate(post.publishedAt) : ''}</time>
                  <span>· {calcReadingTime(post.content)} 分钟阅读</span>
                </div>
                <h2 className="mt-1 font-serif text-2xl font-semibold">
                  <Link href={`/articles/${post.slug}`} className="transition-colors hover:text-primary">
                    {post.title}
                  </Link>
                </h2>
                {post.excerpt && <p className="mt-2 text-muted-foreground">{post.excerpt}</p>}
              </li>
            ))}
          </ul>

          {/* 分页 */}
          {pagination.totalPages > 1 && (
            <nav className="mt-12 flex items-center justify-center gap-2">
              {page > 1 ? (
                <Link
                  href={`/articles?page=${page - 1}`}
                  className="inline-flex size-9 items-center justify-center rounded-md border border-border transition hover:bg-accent"
                  aria-label="上一页"
                >
                  <ChevronLeft className="size-4" />
                </Link>
              ) : (
                <span className="inline-flex size-9 items-center justify-center rounded-md border border-border opacity-30">
                  <ChevronLeft className="size-4" />
                </span>
              )}

              <span className="px-3 text-sm text-muted-foreground">
                {page} / {pagination.totalPages}
              </span>

              {page < pagination.totalPages ? (
                <Link
                  href={`/articles?page=${page + 1}`}
                  className="inline-flex size-9 items-center justify-center rounded-md border border-border transition hover:bg-accent"
                  aria-label="下一页"
                >
                  <ChevronRight className="size-4" />
                </Link>
              ) : (
                <span className="inline-flex size-9 items-center justify-center rounded-md border border-border opacity-30">
                  <ChevronRight className="size-4" />
                </span>
              )}
            </nav>
          )}
        </>
      )}
    </div>
  )
}
