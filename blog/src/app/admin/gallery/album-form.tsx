'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { toast } from 'sonner'
import { isNextRedirectError } from '@/lib/redirect-guard'
import { createAlbum, updateAlbum } from '@/lib/actions/gallery'

interface AlbumFormProps {
  mode: 'create' | 'edit'
  albumId?: string
  initial?: {
    title: string
    description: string
    status: 'draft' | 'published'
  }
}

export function AlbumForm({ mode, albumId, initial }: AlbumFormProps) {
  const router = useRouter()
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(formData: FormData) {
    setSubmitting(true)
    try {
      const res = mode === 'create' ? await createAlbum(formData) : await updateAlbum(albumId!, formData)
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
    <form action={handleSubmit} className="space-y-5">
      <div className="space-y-1.5">
        <Label htmlFor="title">相册标题</Label>
        <Input id="title" name="title" defaultValue={initial?.title} required />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="description">描述（可选）</Label>
        <Textarea id="description" name="description" rows={3} defaultValue={initial?.description} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="status">状态</Label>
        <select
          name="status"
          defaultValue={initial?.status ?? 'draft'}
          className="rounded-md border border-border bg-background px-3 py-2 text-sm"
        >
          <option value="draft">草稿</option>
          <option value="published">发布</option>
        </select>
      </div>
      <div className="flex gap-3">
        <Button type="button" variant="secondary" onClick={() => router.back()}>取消</Button>
        <Button type="submit" disabled={submitting}>
          {submitting ? '保存中…' : mode === 'create' ? '创建' : '保存'}
        </Button>
      </div>
    </form>
  )
}
