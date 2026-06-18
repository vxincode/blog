'use client'

import Link from 'next/link'
import { ArrowUp } from 'lucide-react'

export function Footer({
  siteName = '我的博客',
  footerText,
  friends,
}: {
  siteName?: string
  footerText?: string | null
  friends?: { name: string; url: string }[]
}) {
  const year = new Date().getFullYear()

  function scrollToTop() {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <footer className="mt-auto border-t border-border">
      <div className="mx-auto max-w-[var(--container-content)] px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 sm:grid-cols-3">
          {/* 左：版权 */}
          <div className="text-sm">
            <p className="font-mono text-muted-foreground">{year}</p>
            <p className="mt-1 text-muted-foreground">
              {footerText ?? `© ${siteName}`}
            </p>
          </div>

          {/* 中：友链前 3 */}
          <div>
            {friends && friends.length > 0 && (
              <div className="flex flex-wrap gap-x-4 gap-y-1">
                {friends.slice(0, 3).map((f) => (
                  <Link
                    key={f.url}
                    href={f.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {f.name}
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* 右：回到顶部 */}
          <div className="flex justify-end">
            <button
              onClick={scrollToTop}
              className="inline-flex items-center gap-1.5 rounded-sm px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
              aria-label="回到顶部"
            >
              <ArrowUp className="size-4" />
              回到顶部
            </button>
          </div>
        </div>
      </div>
    </footer>
  )
}
