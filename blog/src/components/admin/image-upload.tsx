'use client'

import { useState, useRef } from 'react'
import Image from 'next/image'
import { Upload, X } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

interface ImageUploadProps {
  value?: string
  onChange: (url: string) => void
  label?: string
  className?: string
}

/** 图片上传组件：调用 /api/upload，返回 URL 后回调 */
export function ImageUpload({ value, onChange, label, className }: ImageUploadProps) {
  const [uploading, setUploading] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  async function handleFile(file: File) {
    setUploading(true)
    try {
      const fd = new FormData()
      fd.set('file', file)
      const res = await fetch('/api/upload', { method: 'POST', body: fd })
      const json = await res.json()
      if (!json.success) {
        toast.error(json.error?.message ?? '上传失败')
        return
      }
      onChange(json.data.url)
      toast.success('上传成功')
    } catch {
      toast.error('网络错误')
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className={cn('space-y-2', className)}>
      {label && <p className="text-sm font-medium">{label}</p>}
      <div className="flex items-center gap-3">
        {value ? (
          <div className="relative size-16 shrink-0 overflow-hidden rounded-md border border-border">
            <Image
              src={value}
              alt="预览"
              fill
              unoptimized
              className="object-cover"
            />
            <button
              type="button"
              onClick={() => onChange('')}
              className="absolute right-0 top-0 z-10 rounded-bl-md bg-background/80 p-0.5"
              aria-label="移除"
            >
              <X className="size-3" />
            </button>
          </div>
        ) : (
          <div className="flex size-16 items-center justify-center rounded-md border border-dashed border-border text-muted-foreground">
            <Upload className="size-4" />
          </div>
        )}
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) handleFile(f)
            e.target.value = ''
          }}
        />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={uploading}
          className="rounded-md border border-border px-3 py-1.5 text-sm transition hover:bg-muted disabled:opacity-50"
        >
          {uploading ? '上传中…' : '选择图片'}
        </button>
      </div>
    </div>
  )
}
