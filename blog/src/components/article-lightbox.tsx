'use client'

/**
 * 文章正文的客户端增强：
 * 1. 图片灯箱：点正文 <img> 全屏放大（事件委托，ESC/遮罩/按钮关闭、锁滚动）。
 * 2. 代码块：把每个 <pre> 包进 figure.code-block，注入头部（语言标签 + 复制按钮）；
 *    行号由 CSS counter 基于 Shiki 输出的 <span class="line"> 生成，无需 JS。
 *
 * 正文是 sanitize-html + Shiki 产出的原始 HTML（dangerouslySetInnerHTML），无法在 SSR
 * 里逐个绑事件，所以这里用容器级事件委托 + 挂载后注入结构。
 */
import { useEffect, useRef, useState } from 'react'

type ActiveImage = { src: string; alt: string }

export function ArticleLightbox({ children }: { children: React.ReactNode }) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState<ActiveImage | null>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    // 1) 代码块：每个 pre 包进 figure.code-block，注入头部（语言标签 + 复制按钮）
    container.querySelectorAll('pre').forEach((pre) => {
      if (pre.parentElement?.classList.contains('code-block')) return
      const code = pre.querySelector('code')
      if (!code) return
      // 优先读 Shiki 写入的 data-lang；兜底再从 class 里找 language-xxx
      const classes = `${code.className} ${pre.className}`
      const lang =
        pre.getAttribute('data-lang') ||
        classes.match(/language-([\w-]+)/)?.[1] ||
        ''

      const figure = document.createElement('figure')
      figure.className = 'code-block'

      const header = document.createElement('div')
      header.className = 'code-header'

      // macOS 风格三个小圆点（纯装饰）
      const dots = document.createElement('span')
      dots.className = 'code-dots'
      dots.setAttribute('aria-hidden', 'true')
      dots.innerHTML = '<i class="dot dot-red"></i><i class="dot dot-yellow"></i><i class="dot dot-green"></i>'

      const langLabel = document.createElement('span')
      langLabel.className = 'code-lang'
      langLabel.textContent = lang || 'text'

      const copyBtn = document.createElement('button')
      copyBtn.type = 'button'
      copyBtn.className = 'code-copy'
      copyBtn.textContent = '复制'
      copyBtn.setAttribute('aria-label', '复制代码')

      header.appendChild(dots)
      header.appendChild(langLabel)
      header.appendChild(copyBtn)
      pre.parentNode?.insertBefore(figure, pre)
      figure.appendChild(header)
      figure.appendChild(pre)
    })

    // 2) 事件委托：复制按钮 / 图片灯箱
    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement

      // 复制按钮
      const copyBtn = target.closest('.code-copy')
      if (copyBtn) {
        const code = copyBtn.closest('.code-block')?.querySelector('code')
        if (code) {
          navigator.clipboard
            .writeText(code.textContent || '')
            .then(() => {
              copyBtn.textContent = '已复制'
              setTimeout(() => {
                copyBtn.textContent = '复制'
              }, 1500)
            })
            .catch(() => {})
        }
        return
      }

      // 图片灯箱
      const img = target.closest('img')
      if (!img || !container.contains(img)) return
      e.preventDefault()
      setActive({ src: img.currentSrc || img.src, alt: img.alt ?? '' })
    }
    container.addEventListener('click', onClick)
    return () => container.removeEventListener('click', onClick)
  }, [])

  // 灯箱打开时：ESC 关闭 + 锁滚动
  useEffect(() => {
    if (!active) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActive(null)
    }
    window.addEventListener('keydown', onKey)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
    }
  }, [active])

  return (
    <>
      <div ref={containerRef} className="lightbox-scope">
        {children}
      </div>

      {active && (
        <div
          className="fixed inset-0 z-[200] flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm animate-in fade-in"
          onClick={() => setActive(null)}
          role="dialog"
          aria-modal="true"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={active.src}
            alt={active.alt}
            className="max-h-[92vh] max-w-[92vw] rounded-lg object-contain shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
          <button
            type="button"
            className="absolute right-4 top-4 flex size-10 items-center justify-center rounded-full bg-white/10 text-lg text-white transition hover:bg-white/20"
            onClick={() => setActive(null)}
            aria-label="关闭"
          >
            ✕
          </button>
        </div>
      )}
    </>
  )
}
