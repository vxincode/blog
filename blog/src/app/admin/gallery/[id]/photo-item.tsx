'use client'

import { useState, useTransition } from 'react'
import Image from 'next/image'
import { Trash2, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import type { Photo } from '@/lib/db/queries/albums'

export function PhotoItem({
  photo,
  onDelete,
}: {
  photo: Photo
  onDelete: (photoId: string) => Promise<void>
}) {
  const [pending, startTransition] = useTransition()
  const [confirming, setConfirming] = useState(false)

  function handleDelete() {
    startTransition(async () => {
      try {
        await onDelete(photo.id)
        toast.success('已删除')
      } catch {
        toast.error('删除失败')
      }
    })
  }

  return (
    <li className="group relative overflow-hidden rounded-lg border border-border">
      <div className="relative aspect-square overflow-hidden bg-muted">
        <Image
          src={photo.thumbnailUrl ?? photo.url}
          alt={photo.caption ?? ''}
          fill
          unoptimized
          sizes="200px"
          className="object-cover"
        />
      </div>
      <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover:opacity-100">
        {pending ? (
          <Loader2 className="size-6 animate-spin text-white" />
        ) : confirming ? (
          <div className="flex flex-col items-center gap-2">
            <span className="text-xs text-white">确认删除？</span>
            <div className="flex gap-2">
              <button onClick={handleDelete} className="rounded bg-destructive px-2 py-1 text-xs text-white">
                删除
              </button>
              <button onClick={() => setConfirming(false)} className="rounded border border-white/50 px-2 py-1 text-xs text-white">
                取消
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => setConfirming(true)}
            className="flex items-center gap-1 rounded bg-destructive px-3 py-1.5 text-xs text-white transition hover:opacity-90"
          >
            <Trash2 className="size-3.5" /> 删除
          </button>
        )}
      </div>
    </li>
  )
}
