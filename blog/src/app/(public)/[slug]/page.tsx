import { notFound } from 'next/navigation'
import { renderContent } from '@/lib/render'
import { getPageBySlug } from '@/lib/db/queries/pages'
import { formatDate } from '@/lib/utils'
import type { Metadata } from 'next'

export const revalidate = 3600

// 排除已知路由前缀，避免冲突
const RESERVED = new Set(['articles', 'moments', 'gallery', 'archive', 'friends', 'guestbook', 'about', 'admin', 'api', 'login', 'setup'])

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  if (RESERVED.has(slug)) return {}
  const page = await getPageBySlug(slug)
  if (!page || page.status !== 'published') return {}
  return { title: page.title }
}

export default async function CustomPagePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  if (RESERVED.has(slug)) notFound()

  const page = await getPageBySlug(slug)
  if (!page || page.status !== 'published') notFound()

  const html = await renderContent(page.content || '')

  return (
    <div>
      <header className="mb-8 border-b border-border pb-6">
        <h1 className="font-serif text-3xl font-semibold sm:text-4xl">{page.title}</h1>
        <time className="mt-2 block font-mono text-xs text-muted-foreground">
          最后更新：{formatDate(page.updatedAt)}
        </time>
      </header>
      <div
        className="prose prose-neutral max-w-none dark:prose-invert prose-headings:font-serif prose-pre:rounded-md prose-pre:border prose-pre:border-border prose-img:rounded-lg"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </div>
  )
}
