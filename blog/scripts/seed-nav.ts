/**
 * 一次性种子脚本：写入默认导航菜单项 + 关于页面
 *
 * 用法：bun run scripts/seed-nav.ts
 *
 * 幂等设计：重复运行不会重复插入（按 label 检查存在性）。
 * 关于页面：若已存在 slug='about' 的 page 记录则复用；否则从 siteSettings.authorBio 迁入。
 */
import { config } from 'dotenv'

config({ path: '.env' })
config({ path: '.env.local', override: true })

import { db } from '../src/lib/db'
import { navItems, pages, siteSettings } from '../src/lib/db/schema'
import { eq } from 'drizzle-orm'

// 核心 8 项（type=custom 的直接给 href；type=page 的占位 label='关于'，后面回填 pageId）
const CUSTOM_NAV: Array<{ label: string; href: string }> = [
  { label: '首页', href: '/' },
  { label: '文章', href: '/articles' },
  { label: '瞬间', href: '/moments' },
  { label: '相册', href: '/gallery' },
  { label: '归档', href: '/archive' },
  { label: '友邻', href: '/friends' },
  { label: '留言', href: '/guestbook' },
]

async function seed() {
  // 1. 关于页面（若不存在则创建，并把 siteSettings.authorBio 迁入）
  let [aboutPage] = await db.select().from(pages).where(eq(pages.slug, 'about')).limit(1)
  if (!aboutPage) {
    const [settings] = await db.select().from(siteSettings).where(eq(siteSettings.id, 1)).limit(1)
    const bio = settings?.authorBio ?? '<p>这里可以写一些关于你自己的介绍。</p>'
    const [created] = await db
      .insert(pages)
      .values({
        title: '关于',
        slug: 'about',
        content: bio,
        status: 'published',
      })
      .returning()
    aboutPage = created
    console.log(`✓ 创建关于页面 (id=${aboutPage.id})`)
  } else {
    console.log(`• 关于页面已存在 (id=${aboutPage.id})`)
  }

  // 2. 写入自定义链接导航项
  let order = 0
  for (const item of CUSTOM_NAV) {
    order++
    const [exists] = await db.select().from(navItems).where(eq(navItems.label, item.label)).limit(1)
    if (exists) {
      console.log(`• 导航项「${item.label}」已存在，跳过`)
      continue
    }
    await db.insert(navItems).values({
      label: item.label,
      type: 'custom',
      href: item.href,
      sortOrder: order,
      isVisible: true,
    })
    console.log(`✓ 导航项「${item.label}」→ ${item.href}`)
  }

  // 3. 关于导航项（关联到 about 页面）
  order++
  const [aboutNav] = await db.select().from(navItems).where(eq(navItems.label, '关于')).limit(1)
  if (aboutNav) {
    if (aboutNav.type !== 'page' || aboutNav.pageId !== aboutPage.id) {
      await db
        .update(navItems)
        .set({ type: 'page', pageId: aboutPage.id, href: null })
        .where(eq(navItems.id, aboutNav.id))
      console.log(`✓ 导航项「关于」已关联到页面`)
    } else {
      console.log(`• 导航项「关于」已正确关联`)
    }
  } else {
    await db.insert(navItems).values({
      label: '关于',
      type: 'page',
      pageId: aboutPage.id,
      sortOrder: order,
      isVisible: true,
    })
    console.log(`✓ 导航项「关于」→ 关联页面`)
  }

  console.log('\n种子数据写入完成。')
  process.exit(0)
}

seed().catch((err) => {
  console.error('种子脚本失败：', err)
  process.exit(1)
})
