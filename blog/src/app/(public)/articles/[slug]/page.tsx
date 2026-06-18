import { notFound } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import { renderContent } from '@/lib/render'
import { getPostBySlug, getPublishedPosts, calcReadingTime } from '@/lib/db/queries/posts'
import { safeScriptJson, formatDate } from '@/lib/utils'
import { CommentSection } from './comment-section'
import { ViewTracker } from './view-tracker'
import { ArticleLightbox } from '@/components/article-lightbox'
import type { Metadata } from 'next'

export async function generateStaticParams() {
  const { items } = await getPublishedPosts(1, 1000)
  return items.map((p) => ({ slug: p.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const post = await getPostBySlug(slug)
  if (!post) return {}
  return {
    title: post.seoTitle ?? post.title,
    description: post.seoDescription ?? post.excerpt ?? undefined,
    alternates: { canonical: post.canonicalUrl ?? undefined },
    openGraph: {
      type: 'article',
      title: post.title,
      description: post.excerpt ?? undefined,
      images: post.coverImage ? [post.coverImage] : [],
      publishedTime: post.publishedAt?.toISOString(),
    },
    twitter: {
      card: post.coverImage ? 'summary_large_image' : 'summary',
      title: post.title,
      description: post.excerpt ?? undefined,
      images: post.coverImage ? [post.coverImage] : undefined,
    },
  }
}

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const post = await getPostBySlug(slug)
  if (!post || post.status !== 'published') notFound()

  const html = await renderContent(post.content || '')

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    datePublished: post.publishedAt?.toISOString(),
    dateModified: post.updatedAt.toISOString(),
    description: post.excerpt,
    image: post.coverImage,
    mainEntityOfPage: { '@type': 'WebPage', '@id': `/articles/${post.slug}` },
  }

  return (
    <article>
      <ViewTracker postId={post.id} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeScriptJson(jsonLd) }}
      />

      <header className="mb-8 border-b border-border pb-6">
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <time className="font-mono">{post.publishedAt ? formatDate(post.publishedAt) : ''}</time>
          <span>· {calcReadingTime(post.content)} 分钟阅读</span>
          {post.viewCount > 0 && <span>· {post.viewCount} 次浏览</span>}
        </div>
        <h1 className="mt-2 font-serif text-3xl font-semibold sm:text-4xl">{post.title}</h1>
        {post.excerpt && <p className="mt-3 text-muted-foreground">{post.excerpt}</p>}
      </header>

      {post.coverImage && (
        <div className="relative mb-8 aspect-video w-full overflow-hidden rounded-lg border border-border">
          <Image
            src={post.coverImage}
            alt={post.title}
            fill
            priority
            sizes="(max-width: 768px) 100vw, 760px"
            className="object-cover"
          />
        </div>
      )}

      <ArticleLightbox>
        <div
          className="prose prose-neutral max-w-none dark:prose-invert prose-headings:font-serif prose-pre:rounded-md prose-pre:border prose-pre:border-border prose-img:rounded-lg"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      </ArticleLightbox>

      {post.tags.length > 0 && (
        <footer className="mt-10 flex flex-wrap gap-2 border-t border-border pt-6">
          {post.tags.map((t) => (
            <span key={t.id} className="rounded-md bg-muted px-2 py-1 text-xs text-muted-foreground">
              #{t.name}
            </span>
          ))}
        </footer>
      )}

      {/* 评论区 */}
      <CommentSection postId={post.id} />

      <nav className="mt-10 grid grid-cols-2 gap-4">
        {post.prev ? (
          <Link
            href={`/articles/${post.prev.slug}`}
            className="rounded-md border border-border p-4 transition-colors hover:border-primary"
          >
            <span className="text-xs text-muted-foreground">← 上一篇</span>
            <p className="mt-1 text-sm font-medium">{post.prev.title}</p>
          </Link>
        ) : (
          <div />
        )}
        {post.next ? (
          <Link
            href={`/articles/${post.next.slug}`}
            className="rounded-md border border-border p-4 text-right transition-colors hover:border-primary"
          >
            <span className="text-xs text-muted-foreground">下一篇 →</span>
            <p className="mt-1 text-sm font-medium">{post.next.title}</p>
          </Link>
        ) : (
          <div />
        )}
      </nav>
    </article>
  )
}
