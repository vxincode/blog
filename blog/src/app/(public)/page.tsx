import Link from 'next/link'
import { getPublishedPosts } from '@/lib/db/queries/posts'
import { getSiteSettings } from '@/lib/db/queries/settings'
import { calcReadingTime } from '@/lib/db/queries/posts'
import { formatDate } from '@/lib/utils'
import { Pin } from 'lucide-react'

export const revalidate = 3600

export default async function HomePage() {
  const [{ items: recentPosts }, settings] = await Promise.all([
    getPublishedPosts(1, 5),
    getSiteSettings(),
  ])

  return (
    <div className="space-y-16">
      {/* Hero */}
      <section className="border-b border-border pb-10">
        <h1 className="font-serif text-4xl font-semibold sm:text-5xl">
          {settings?.siteName ?? '我的博客'}
        </h1>
        {settings?.siteDescription && (
          <p className="mt-4 text-lg text-muted-foreground">{settings.siteDescription}</p>
        )}
        <div className="mt-6 flex gap-3">
          <Link
            href="/articles"
            className="rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground transition hover:opacity-90"
          >
            阅读文章
          </Link>
          <Link
            href="/about"
            className="rounded-md border border-border px-4 py-2 text-sm transition hover:bg-muted"
          >
            关于我
          </Link>
        </div>
      </section>

      {/* 最新文章 */}
      <section>
        <div className="mb-6 flex items-center justify-between">
          <h2 className="font-serif text-2xl font-semibold">最新文章</h2>
          <Link href="/articles" className="text-sm text-muted-foreground hover:text-foreground">
            查看全部 →
          </Link>
        </div>
        {recentPosts.length === 0 ? (
          <p className="text-muted-foreground">还没有文章，去后台发布第一篇吧。</p>
        ) : (
          <ul className="space-y-6">
            {recentPosts.map((post) => (
              <li key={post.id} className="border-l-2 border-border pl-4 transition-colors hover:border-primary">
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  {post.isPinned && (
                    <span className="inline-flex items-center gap-0.5 rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary">
                      <Pin className="size-2.5" /> 置顶
                    </span>
                  )}
                  <time className="font-mono">{post.publishedAt ? formatDate(post.publishedAt) : ''}</time>
                  <span>· {calcReadingTime(post.content)} 分钟阅读</span>
                </div>
                <h3 className="mt-1 font-serif text-xl font-semibold">
                  <Link href={`/articles/${post.slug}`} className="transition-colors hover:text-primary">
                    {post.title}
                  </Link>
                </h3>
                {post.excerpt && <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{post.excerpt}</p>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
