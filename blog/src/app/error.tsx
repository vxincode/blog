'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { AlertCircle } from 'lucide-react'

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <AlertCircle className="mb-4 size-16 text-destructive/40" />
      <h1 className="font-serif text-2xl font-semibold">出错了</h1>
      <p className="mt-2 text-muted-foreground">
        页面加载时发生错误，请重试
      </p>
      <div className="mt-6 flex gap-3">
        <button
          onClick={reset}
          className="inline-flex items-center rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground transition hover:bg-primary/90"
        >
          重试
        </button>
        <Link
          href="/"
          className="inline-flex items-center rounded-md border border-border px-4 py-2 text-sm transition hover:bg-accent"
        >
          返回首页
        </Link>
      </div>
    </div>
  )
}
