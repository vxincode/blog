import { getSiteSettings } from '@/lib/db/queries/settings'
import { SettingsForm } from './settings-form'

export const metadata = { title: '站点设置' }

export default async function AdminSettingsPage() {
  const settings = await getSiteSettings()

  const socialLinks = (settings?.socialLinks ?? {}) as Record<string, string>

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="mb-6 font-serif text-2xl font-semibold">站点设置</h1>
      <SettingsForm
        initial={{
          siteName: settings?.siteName ?? '',
          siteDescription: settings?.siteDescription ?? '',
          authorName: settings?.authorName ?? '',
          authorBio: settings?.authorBio ?? '',
          authorAvatar: settings?.authorAvatar ?? '',
          footerText: settings?.footerText ?? '',
          seoKeywords: settings?.seoKeywords ?? '',
          github: socialLinks.github ?? '',
          twitter: socialLinks.twitter ?? '',
          email: socialLinks.email ?? '',
          logoUrl: settings?.logoUrl ?? '',
        }}
      />
    </div>
  )
}
