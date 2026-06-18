import Image from 'next/image'
import { renderContent } from '@/lib/render'
import { getPageBySlug } from '@/lib/db/queries/pages'
import { getSiteSettings } from '@/lib/db/queries/settings'
import { formatDate } from '@/lib/utils'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: '关于', description: '关于本站与作者。' }
export const revalidate = 3600

export default async function AboutPage() {
  const settings = await getSiteSettings()
  const aboutPage = await getPageBySlug('about')

  // 优先用 pages 表的 about 记录；不存在则回退到 siteSettings.authorBio（兼容未 seed 的环境）
  const content = aboutPage?.content ?? settings?.authorBio ?? '暂无介绍。'
  const html = await renderContent(content)

  return (
    <div>
      <h1 className="mb-8 font-serif text-3xl font-semibold">关于</h1>
      {settings?.authorAvatar && (
        <Image
          src={settings.authorAvatar}
          alt={settings.authorName ?? '作者'}
          width={96}
          height={96}
          className="mb-6 size-24 rounded-full border border-border object-cover"
        />
      )}
      {settings?.authorName && (
        <h2 className="mb-4 text-xl font-medium">{settings.authorName}</h2>
      )}
      {aboutPage && (
        <time className="mb-6 block font-mono text-xs text-muted-foreground">
          最后更新：{formatDate(aboutPage.updatedAt)}
        </time>
      )}
      <div
        className="prose prose-neutral max-w-none dark:prose-invert prose-headings:font-serif prose-pre:rounded-md prose-pre:border prose-pre:border-border prose-img:rounded-lg"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </div>
  )
}
