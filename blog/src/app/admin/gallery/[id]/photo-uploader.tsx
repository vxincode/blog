'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Upload, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { addPhoto } from './actions'

export function PhotoUploader({ albumId }: { albumId: string }) {
  const router = useRouter()
  const [uploading, startUpload] = useTransition()
  const [dragOver, setDragOver] = useState(false)

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return
    const valid = Array.from(files).filter((f) => f.type.startsWith('image/'))
    if (valid.length !== files.length) {
      toast.warning('已忽略非图片文件')
    }
    if (valid.length === 0) return

    startUpload(async () => {
      let ok = 0
      let fail = 0
      for (const file of valid) {
        try {
          await addPhoto(albumId, file)
          ok++
        } catch {
          fail++
        }
      }
      if (ok > 0) toast.success(`上传成功 ${ok} 张${fail > 0 ? `，失败 ${fail} 张` : ''}`)
      else if (fail > 0) toast.error(`上传失败 ${fail} 张`)
      router.refresh()
    })
  }

  return (
    <label
      onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault()
        setDragOver(false)
        handleFiles(e.dataTransfer.files)
      }}
      className={`flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed p-8 transition-colors ${
        dragOver ? 'border-primary bg-primary/5' : 'border-border hover:border-ring'
      }`}
    >
      <input
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
        disabled={uploading}
      />
      {uploading ? (
        <>
          <Loader2 className="size-8 animate-spin text-muted-foreground" />
          <p className="mt-2 text-sm text-muted-foreground">上传中…</p>
        </>
      ) : (
        <>
          <Upload className="size-8 text-muted-foreground" />
          <p className="mt-2 text-sm font-medium">点击或拖拽图片到此处上传</p>
          <p className="mt-1 text-xs text-muted-foreground">支持 jpg/png/webp/gif，单张 ≤ 5MB</p>
        </>
      )}
    </label>
  )
}
