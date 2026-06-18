'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { ImageUpload } from '@/components/admin/image-upload'
import { toast } from 'sonner'
import { updateSiteSettings } from '@/lib/actions/settings'

interface Initial {
  siteName: string
  siteDescription: string
  authorName: string
  authorBio: string
  authorAvatar: string
  footerText: string
  seoKeywords: string
  github: string
  twitter: string
  email: string
  logoUrl: string
}

export function SettingsForm({ initial }: { initial: Initial }) {
  const [saving, setSaving] = useState(false)
  const [values, setValues] = useState<Initial>(initial)

  function update<K extends keyof Initial>(key: K, val: Initial[K]) {
    setValues((prev) => ({ ...prev, [key]: val }))
  }

  async function handleSubmit(formData: FormData) {
    setSaving(true)
    const res = await updateSiteSettings(formData)
    if (res?.error) {
      toast.error(Object.values(res.error).flat().join('；'))
    } else {
      toast.success('设置已保存')
    }
    setSaving(false)
  }

  return (
    <form action={handleSubmit} className="space-y-6">
      {/* 站点信息 */}
      <section className="space-y-4">
        <h2 className="border-b border-border pb-2 text-sm font-medium text-muted-foreground">站点信息</h2>
        <div className="space-y-1.5">
          <Label>站点 LOGO</Label>
          <p className="text-xs text-muted-foreground">上传图片作为 LOGO，留空则使用文字 LOGO（站点名称）</p>
          <ImageUpload value={values.logoUrl} onChange={(url) => update('logoUrl', url)} />
          <input type="hidden" name="logoUrl" value={values.logoUrl} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="siteName">站点名称 *</Label>
          <Input id="siteName" name="siteName" value={values.siteName} onChange={(e) => update('siteName', e.target.value)} required />
          <p className="text-xs text-muted-foreground">未上传 LOGO 时显示为文字 LOGO</p>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="siteDescription">站点描述</Label>
          <Textarea id="siteDescription" name="siteDescription" rows={2} value={values.siteDescription} onChange={(e) => update('siteDescription', e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="footerText">页脚文字</Label>
          <Input id="footerText" name="footerText" value={values.footerText} onChange={(e) => update('footerText', e.target.value)} placeholder="© 2026 你的名字" />
        </div>
      </section>

      {/* 作者信息 */}
      <section className="space-y-4">
        <h2 className="border-b border-border pb-2 text-sm font-medium text-muted-foreground">作者信息</h2>
        <div className="space-y-1.5">
          <Label htmlFor="authorName">显示名称</Label>
          <Input id="authorName" name="authorName" value={values.authorName} onChange={(e) => update('authorName', e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="authorAvatar">头像 URL</Label>
          <Input id="authorAvatar" name="authorAvatar" value={values.authorAvatar} onChange={(e) => update('authorAvatar', e.target.value)} placeholder="/uploads/..." />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="authorBio">个人简介（Markdown）</Label>
          <Textarea id="authorBio" name="authorBio" rows={5} value={values.authorBio} onChange={(e) => update('authorBio', e.target.value)} />
        </div>
      </section>

      {/* 社交链接 */}
      <section className="space-y-4">
        <h2 className="border-b border-border pb-2 text-sm font-medium text-muted-foreground">社交链接</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="github">GitHub</Label>
            <Input id="github" name="github" value={values.github} onChange={(e) => update('github', e.target.value)} placeholder="https://github.com/..." />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="twitter">Twitter</Label>
            <Input id="twitter" name="twitter" value={values.twitter} onChange={(e) => update('twitter', e.target.value)} placeholder="https://twitter.com/..." />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="email">邮箱</Label>
            <Input id="email" name="email" value={values.email} onChange={(e) => update('email', e.target.value)} placeholder="you@example.com" />
          </div>
        </div>
      </section>

      {/* SEO */}
      <section className="space-y-4">
        <h2 className="border-b border-border pb-2 text-sm font-medium text-muted-foreground">SEO</h2>
        <div className="space-y-1.5">
          <Label htmlFor="seoKeywords">站点关键词（逗号分隔）</Label>
          <Input id="seoKeywords" name="seoKeywords" value={values.seoKeywords} onChange={(e) => update('seoKeywords', e.target.value)} placeholder="博客, 技术, 生活" />
        </div>
      </section>

      <div className="flex justify-end">
        <Button type="submit" disabled={saving}>
          {saving ? '保存中…' : '保存设置'}
        </Button>
      </div>
    </form>
  )
}
