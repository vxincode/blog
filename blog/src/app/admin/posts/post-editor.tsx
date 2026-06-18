'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { toast } from 'sonner'
import RichTextEditor from '@/components/editor/RichTextEditorLazy'
import { isNextRedirectError } from '@/lib/redirect-guard'
import { createPost, updatePost } from '@/lib/actions/posts'

interface PostEditorProps {
  mode: 'create' | 'edit'
  postId?: string
  initial?: {
    title: string
    slug: string
    content: string
    excerpt: string
    coverImage: string
    status: 'draft' | 'published'
    isPinned: boolean
    seoTitle: string
    seoDescription: string
  }
}

export function PostEditor({ mode, postId, initial }: PostEditorProps) {
  const router = useRouter()
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(formData: FormData) {
    setSubmitting(true)
    try {
      const res = mode === 'create' ? await createPost(formData) : await updatePost(postId!, formData)
      if (res?.error) {
        toast.error(Object.values(res.error).flat().join('；'))
        setSubmitting(false)
      }
      // 成功会 redirect，不会执行到这里
    } catch (err) {
      // redirect() 是靠抛 NEXT_REDIRECT 信号实现的，必须放行让路由接管
      if (isNextRedirectError(err)) throw err
      toast.error('保存失败')
      setSubmitting(false)
    }
  }

  return (
    <form action={handleSubmit} className="space-y-6">
      <div className="space-y-1.5">
        <Label htmlFor="title">标题</Label>
        <Input id="title" name="title" defaultValue={initial?.title} required />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="slug">URL 标识 (slug)</Label>
        <Input
          id="slug"
          name="slug"
          defaultValue={initial?.slug}
          placeholder="my-first-post"
          required
          pattern="[a-z0-9\-]+"
        />
        <p className="text-xs text-muted-foreground">只能包含小写字母、数字、连字符，将用于 /articles/&#123;slug&#125;</p>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="content">正文</Label>
        <RichTextEditor
          name="content"
          initialValue={initial?.content}
          height={520}
          placeholder="开始书写…（可粘贴图片、插入代码块等）"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="excerpt">摘要（留空自动生成）</Label>
          <Textarea id="excerpt" name="excerpt" rows={2} defaultValue={initial?.excerpt} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="coverImage">封面图 URL</Label>
          <Input id="coverImage" name="coverImage" defaultValue={initial?.coverImage} placeholder="/uploads/..." />
        </div>
      </div>

      <details className="rounded-md border border-border p-4">
        <summary className="cursor-pointer text-sm font-medium">SEO 设置（可选）</summary>
        <div className="mt-4 space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="seoTitle">SEO 标题</Label>
            <Input id="seoTitle" name="seoTitle" defaultValue={initial?.seoTitle} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="seoDescription">SEO 描述</Label>
            <Input id="seoDescription" name="seoDescription" defaultValue={initial?.seoDescription} />
          </div>
        </div>
      </details>

      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <select
            name="status"
            defaultValue={initial?.status ?? 'draft'}
            className="rounded-md border border-border bg-background px-3 py-2 text-sm"
          >
            <option value="draft">保存为草稿</option>
            <option value="published">发布</option>
          </select>
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            name="isPinned"
            defaultChecked={initial?.isPinned}
            className="size-4"
          />
          置顶
        </label>
        <div className="flex-1" />
        <Button type="button" variant="secondary" onClick={() => router.back()}>
          取消
        </Button>
        <Button type="submit" disabled={submitting}>
          {submitting ? '保存中…' : mode === 'create' ? '创建' : '保存'}
        </Button>
      </div>
    </form>
  )
}
