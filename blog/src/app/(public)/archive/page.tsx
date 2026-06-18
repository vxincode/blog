import Link from 'next/link'
import { getArchive } from '@/lib/db/queries/posts'
import { formatDate } from '@/lib/utils'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: '归档', description: '按时间归档浏览全部文章。' }
export const revalidate = 3600

export default async function ArchivePage() {
  const archive = await getArchive()

  return (
    <div>
      <h1 className="mb-8 font-serif text-3xl font-semibold">归档</h1>
      {archive.length === 0 ? (
        <p className="text-muted-foreground">还没有内容。</p>
      ) : (
        <div className="space-y-10">
          {archive.map((yearGroup) => (
            <section key={yearGroup.year}>
              <h2 className="mb-4 font-serif text-2xl font-semibold">{yearGroup.year}</h2>
              <div className="space-y-6">
                {yearGroup.months.map((monthGroup) => (
                  <div key={monthGroup.month}>
                    <h3 className="mb-2 text-sm font-medium text-muted-foreground">
                      {monthGroup.month} 月 · {monthGroup.count} 篇
                    </h3>
                    <ul className="space-y-1 border-l border-border pl-4">
                      {monthGroup.posts.map((p) => (
                        <li key={p.id} className="flex items-center gap-3">
                          <time className="font-mono text-xs text-muted-foreground">
                            {p.publishedAt ? formatDate(p.publishedAt) : ''}
                          </time>
                          <Link href={`/articles/${p.slug}`} className="text-sm hover:text-primary">
                            {p.title}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  )
}
