import { redirect } from 'next/navigation'
import { Header } from '@/components/layout/header'
import { Footer } from '@/components/layout/footer'
import { getSiteSettings } from '@/lib/db/queries/settings'
import { getNavItemsResolved } from '@/lib/navigation'
import { getFriends } from '@/lib/db/queries/friends'
import { isSetupRequired } from '@/lib/setup'

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  // 引导守卫：未初始化时重定向到 /setup
  if (await isSetupRequired()) {
    redirect('/setup')
  }

  const [settings, navItems, friends] = await Promise.all([
    getSiteSettings(),
    getNavItemsResolved(),
    getFriends(),
  ])

  return (
    <>
      <a
        href="#main"
        className="sr-only rounded-md bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100]"
      >
        跳到主内容
      </a>
      <Header navItems={navItems} siteName={settings?.siteName ?? '我的博客'} logoUrl={settings?.logoUrl} />
      <main id="main" className="mx-auto w-full max-w-[var(--container-content)] flex-1 px-4 py-12 sm:px-6 lg:px-8">
        {children}
      </main>
      <Footer
        siteName={settings?.siteName ?? '我的博客'}
        footerText={settings?.footerText}
        friends={friends.map(f => ({ name: f.name, url: f.url }))}
      />
    </>
  )
}
