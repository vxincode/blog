'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { toast } from 'sonner'
import { isNextRedirectError } from '@/lib/redirect-guard'
import RichTextEditor from '@/components/editor/RichTextEditorLazy'
import { createPage, updatePage } from '@/lib/actions/pages'

interface PageEditorProps {
  mode: 'create' | 'edit'
  pageId?: string
  initial?: {
    title: string
    slug: string
    content: string
    status: 'draft' | 'published'
  }
}

export function PageEditor({ mode, pageId, initial }: PageEditorProps) {
  const router = useRouter()
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(formData: FormData) {
    setSubmitting(true)
    try {
      const res = mode === 'create' ? await createPage(formData) : await updatePage(pageId!, formData)
      if (res?.error) {
        toast.error(Object.values(res.error).flat().join('；'))
        setSubmitting(false)
      }
    } catch (err) {
      if (isNextRedirectError(err)) throw err
      toast.error('保存失败')
      setSubmitting(false)
    }
  }

  return (
    <form action={handleSubmit} className="space-y-6">
      <div className="space-y-1.5">
        <Label htmlFor="title">页面标题</Label>
        <Input id="title" name="title" defaultValue={initial?.title} required />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="slug">URL 标识 (slug)</Label>
        <Input
          id="slug"
          name="slug"
          defaultValue={initial?.slug}
          placeholder="about（留空自动生成）"
        />
        <p className="text-xs text-muted-foreground">访问路径为 /&#123;slug&#125;，只能含小写字母、数字、连字符</p>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="content">页面内容</Label>
        <RichTextEditor
          name="content"
          initialValue={initial?.content}
          height={480}
          placeholder="编写页面内容…"
        />
      </div>

      {/* 发布设置 */}
      <div className="grid gap-4 rounded-lg border border-border p-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="status">状态</Label>
          <select
            name="status"
            defaultValue={initial?.status ?? 'draft'}
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
          >
            <option value="draft">草稿</option>
            <option value="published">发布</option>
          </select>
        </div>
        <p className="flex items-end text-xs text-muted-foreground">
          想让此页面出现在顶部导航？请到「导航」管理页新建导航项并关联本页面。
        </p>
      </div>

      <div className="flex justify-end gap-3">
        <Button type="button" variant="secondary" onClick={() => router.back()}>取消</Button>
        <Button type="submit" disabled={submitting}>
          {submitting ? '保存中…' : mode === 'create' ? '创建' : '保存'}
        </Button>
      </div>
    </form>
  )
}
