'use client'

import { useState, useRef } from 'react'
import { ImagePlus, X, Send } from 'lucide-react'
import { toast } from 'sonner'
import { createMoment } from '@/lib/actions/moments'

const MAX_IMAGES = 9

interface SelectedImage {
  file: File
  url: string // 本地预览 blob URL，选中时创建、移除时 revoke
}

export function MomentComposer() {
  const formRef = useRef<HTMLFormElement>(null)
  const [content, setContent] = useState('')
  const [images, setImages] = useState<SelectedImage[]>([])
  const [submitting, setSubmitting] = useState(false)

  function handleImageSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? [])
    const remaining = MAX_IMAGES - images.length
    const valid = files.filter((f) => f.type.startsWith('image/')).slice(0, remaining)
    if (valid.length < files.length) toast.warning(`最多 ${MAX_IMAGES} 张`)
    // 在事件里创建 blob URL（setState 只在事件中发生，符合 React 规则）
    const next = valid.map((file) => ({ file, url: URL.createObjectURL(file) }))
    setImages([...images, ...next])
    e.target.value = '' // 清空 input 以便能重复选择同一文件
  }

  function removeImage(index: number) {
    URL.revokeObjectURL(images[index].url) // 移除时立即释放，避免内存泄漏
    setImages(images.filter((_, i) => i !== index))
  }

  async function handleSubmit(formData: FormData) {
    if (!content.trim()) {
      toast.error('内容不能为空')
      return
    }
    setSubmitting(true)
    images.forEach((img) => formData.append('images', img.file))
    try {
      const res = await createMoment(formData)
      if (res?.error) {
        toast.error(Object.values(res.error).flat().join('；'))
        setSubmitting(false)
      }
      // 成功会 redirect，不执行下面
    } catch {
      toast.error('发布失败')
      setSubmitting(false)
    }
  }

  return (
    <form ref={formRef} action={handleSubmit} className="rounded-lg border border-border bg-background p-4">
      <textarea
        name="content"
        rows={3}
        value={content}
        onChange={(e) => setContent(e.target.value)}
        maxLength={1000}
        placeholder="此刻在想什么…"
        className="w-full resize-none rounded-md border border-border bg-background p-3 text-sm outline-none focus:border-primary"
      />

      {/* 图片预览 */}
      {images.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-2">
          {images.map((img, i) => (
            <div key={`${img.file.name}-${img.file.lastModified}-${i}`} className="relative size-20">
              {/* blob URL（本地文件预览），next/image 不适用，用原生 img */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img.url} alt="" className="size-full rounded-md border border-border object-cover" />
              <button
                type="button"
                onClick={() => removeImage(i)}
                className="absolute -right-1.5 -top-1.5 flex size-5 items-center justify-center rounded-full bg-destructive text-white"
              >
                <X className="size-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="mt-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <label className="flex cursor-pointer items-center gap-1 text-sm text-muted-foreground transition hover:text-foreground">
            <ImagePlus className="size-4" />
            <span>图片 {images.length}/{MAX_IMAGES}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              multiple
              className="hidden"
              onChange={handleImageSelect}
              disabled={images.length >= MAX_IMAGES}
            />
          </label>
          <input
            name="mood"
            placeholder="心情（可选）"
            maxLength={50}
            className="w-32 rounded-md border border-border bg-background px-2 py-1 text-xs outline-none focus:border-primary"
          />
          <input type="hidden" name="status" value="published" />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">{content.length}/1000</span>
          <button
            type="submit"
            disabled={submitting || !content.trim()}
            className="inline-flex items-center gap-1 rounded-md bg-primary px-4 py-1.5 text-sm text-primary-foreground transition hover:opacity-90 disabled:opacity-50"
          >
            {submitting ? '发布中…' : <><Send className="size-3.5" /> 发布</>}
          </button>
        </div>
      </div>
    </form>
  )
}
