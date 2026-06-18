import Link from 'next/link'
import { FileQuestion } from 'lucide-react'

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <FileQuestion className="mb-4 size-16 text-muted-foreground/40" />
      <h1 className="font-serif text-4xl font-semibold">404</h1>
      <p className="mt-2 text-muted-foreground">页面不存在或已被移除</p>
      <Link
        href="/"
        className="mt-6 inline-flex items-center rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground transition hover:bg-primary/90"
      >
        返回首页
      </Link>
    </div>
  )
}
