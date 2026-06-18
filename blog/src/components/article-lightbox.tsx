'use client'

/**
 * 文章正文的客户端增强：
 * 1. 图片灯箱：点正文 <img> 全屏放大（事件委托，ESC/遮罩/按钮关闭、锁滚动）。
 * 2. 代码块：把每个 <pre> 包进 figure.code-block，注入头部（语言标签 + 复制按钮）；
 *    超过阈值行数自动折叠，底部渐变遮罩 + 展开按钮；
 *    行号由 CSS counter 基于 Shiki 输出的 <span class="line"> 生成，无需 JS。
 *
 * 正文是 sanitize-html + Shiki 产出的原始 HTML（dangerouslySetInnerHTML），无法在 SSR
 * 里逐个绑事件，所以这里用容器级事件委托 + 挂载后注入结构。
 */
import { useEffect, useRef, useState } from 'react'
import { getLanguageName } from '@/lib/languages'

// 代码超过此行数自动折叠（默认显示前 N 行 + 渐变遮罩 + 展开按钮）
const COLLAPSE_THRESHOLD = 20
const COLLAPSE_VISIBLE_LINES = 15

// 复制按钮图标（内联 SVG，避免在客户端 DOM 里动态创建 React 组件）
const COPY_ICON =
  '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>'
const CHECK_ICON =
  '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>'

type ActiveImage = { src: string; alt: string }

export function ArticleLightbox({ children }: { children: React.ReactNode }) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState<ActiveImage | null>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    // 1) 代码块：每个 pre 包进 figure.code-block，注入头部 + 折叠
    container.querySelectorAll('pre').forEach((pre) => {
      if (pre.parentElement?.classList.contains('code-block')) return
      const code = pre.querySelector('code')
      if (!code) return

      // 语言：优先 Shiki 写入的 data-lang，兜底从 class 找 language-xxx
      const classes = `${code.className} ${pre.className}`
      const rawLang =
        pre.getAttribute('data-lang') ||
        classes.match(/language-([\w-]+)/)?.[1] ||
        ''
      const langLabel = getLanguageName(rawLang)

      // 行数：数 Shiki 输出的 <span class="line">
      const lineCount = code.querySelectorAll(':scope > .line').length
      const shouldCollapse = lineCount >= COLLAPSE_THRESHOLD

      // 组装 figure 结构
      const figure = document.createElement('figure')
      figure.className = 'code-block'
      if (shouldCollapse) figure.classList.add('code-block--collapsed')

      // 头部栏：语言标签 + 复制按钮
      const header = document.createElement('div')
      header.className = 'code-block__header'

      const langEl = document.createElement('span')
      langEl.className = 'code-block__lang'
      langEl.textContent = langLabel

      const copyBtn = document.createElement('button')
      copyBtn.type = 'button'
      copyBtn.className = 'code-block__copy'
      copyBtn.setAttribute('aria-label', '复制代码')
      copyBtn.innerHTML = `<span class="code-block__copy-icon">${COPY_ICON}</span><span class="code-block__copy-text">复制</span>`

      header.appendChild(langEl)
      header.appendChild(copyBtn)

      // 代码体容器（用于折叠时的 overflow 控制）
      const body = document.createElement('div')
      body.className = 'code-block__body'

      pre.parentNode?.insertBefore(figure, pre)
      figure.appendChild(header)
      body.appendChild(pre)
      figure.appendChild(body)

      // 折叠：注入展开按钮 + 渐变遮罩
      if (shouldCollapse) {
        const overlay = document.createElement('div')
        overlay.className = 'code-block__overlay'

        const expandBtn = document.createElement('button')
        expandBtn.type = 'button'
        expandBtn.className = 'code-block__expand'
        expandBtn.textContent = `展开剩余 ${lineCount - COLLAPSE_VISIBLE_LINES} 行`

        overlay.appendChild(expandBtn)
        figure.appendChild(overlay)
      }
    })

    // 2) 事件委托：复制 / 展开/收起 / 图片灯箱
    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement

      // 复制按钮
      const copyBtn = target.closest('.code-block__copy')
      if (copyBtn) {
        const code = copyBtn.closest('.code-block')?.querySelector('code')
        if (code) {
          navigator.clipboard
            .writeText(code.textContent || '')
            .then(() => {
              copyBtn.classList.add('code-block__copy--done')
              copyBtn.querySelector('.code-block__copy-icon')!.innerHTML = CHECK_ICON
              copyBtn.querySelector('.code-block__copy-text')!.textContent = '已复制'
              setTimeout(() => {
                copyBtn.classList.remove('code-block__copy--done')
                copyBtn.querySelector('.code-block__copy-icon')!.innerHTML = COPY_ICON
                copyBtn.querySelector('.code-block__copy-text')!.textContent = '复制'
              }, 1500)
            })
            .catch(() => {})
        }
        return
      }

      // 展开/收起按钮
      const expandBtn = target.closest('.code-block__expand')
      if (expandBtn) {
        const figure = expandBtn.closest('.code-block')
        if (!figure) return
        const collapsed = figure.classList.toggle('code-block--collapsed')
        const remaining =
          figure.querySelectorAll('pre .line').length - COLLAPSE_VISIBLE_LINES
        expandBtn.textContent = collapsed
          ? `展开剩余 ${remaining} 行`
          : '收起'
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
