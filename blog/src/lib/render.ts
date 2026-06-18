/**
 * 内容渲染工具
 *
 * 历史上本站正文/页面用 Markdown 存储，通过 marked 渲染。
 * 现在后台改用 wangEditor 富文本编辑器，输出 HTML。
 * 为了兼容存量数据，这里做格式自动判定：
 *   - 看起来像 HTML（以 < 开头并包含块级标签）→ 原样返回
 *   - 否则视为 Markdown，交给 marked 解析
 */
import { marked } from 'marked'
import { unified } from 'unified'
import rehypeParse from 'rehype-parse'
import rehypeShiki from '@shikijs/rehype'
import rehypeStringify from 'rehype-stringify'

// 以块级标签开头判定为 HTML。包含 style/script：富文本粘贴的 HTML 偶尔以
// <style>/<script> 起始，否则会被误判为 Markdown 导致摘要提取残留样式/脚本内容。
const HTML_BLOCK_PATTERN = /^\s*<(p|h[1-6]|div|section|article|ul|ol|li|blockquote|pre|table|img|figure|style|script|h1|h2|h3|h4)\b/i

/** sanitize-html 配置：允许富文本编辑器的常用标签，禁止脚本/事件/危险属性 */
const SANITIZE_OPTIONS = {
  allowedTags: [
    'p', 'br', 'hr', 'span', 'div',
    'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
    'strong', 'b', 'em', 'i', 'u', 's', 'sub', 'sup', 'mark',
    'blockquote', 'pre', 'code',
    'ul', 'ol', 'li',
    'a', 'img', 'figure', 'figcaption',
    'table', 'thead', 'tbody', 'tr', 'th', 'td',
    'video', 'source',
  ],
  allowedAttributes: {
    a: ['href', 'title', 'target', 'rel'],
    img: ['src', 'alt', 'title', 'width', 'height'],
    video: ['src', 'controls', 'width', 'height'],
    source: ['src', 'type'],
    span: ['style', 'class'],
    div: ['style', 'class'],
    p: ['style'],
    td: ['style', 'colspan', 'rowspan'],
    th: ['style', 'colspan', 'rowspan'],
    code: ['class'],
  },
  allowedStyles: {
    '*': {
      color: [/^#?[0-9a-fA-Z]+$/i, /^(rgb|hsl)a?\(/],
      'background-color': [/^#?[0-9a-fA-Z]+$/i, /^(rgb|hsl)a?\(/],
      'text-align': [/^(left|center|right|justify)$/],
      'font-size': [/^\d+(px|em|rem|%)$/],
      // 放行编辑器「字体」菜单设置的 font-family：只允许字体名（中英文/数字/空格/逗号/引号/连字符），
      // 不允许括号/分号，杜绝 url()/expression() 等 CSS 注入（font-family 本身也无法承载这些）。
      'font-family': [/^[\w一-鿿\s,'"-]+$/],
      'text-indent': [/^\d+(px|em|rem|%)$/],
      'line-height': [/^\d*(\.\d+)?$/],
    },
  },
  allowedSchemes: ['http', 'https', 'mailto'],
  transformTags: {
    a: (_tag: string, attribs: Record<string, string>) => ({
      tagName: 'a',
      attribs: { ...attribs, target: '_blank', rel: 'noopener noreferrer' },
    }),
  },
}

/** 判断内容是否已经是 HTML（来自富文本编辑器） */
export function looksLikeHtml(content: string): boolean {
  const trimmed = content.trim()
  if (!trimmed) return false
  // wangEditor 输出通常是 <p>...</p> 或 <h1-2>...</h1-2>
  if (HTML_BLOCK_PATTERN.test(trimmed)) return true
  // wangEditor 空内容时通常是 <p><br></p>
  if (trimmed === '<p><br></p>') return true
  return false
}

// 语法高亮管道：先 sanitize 消毒（安全），再用 Shiki 给 <pre><code> 上色。
// GitHub Dark 主题：柔和专业的配色，背景 #24292e，明暗模式下都显示同一深色。
// 把语言写进 data-lang 供前端「头部语言标签」读取。全部在服务端运行（SSR/ISR）。
const highlightProcessor = unified()
  .use(rehypeParse, { fragment: true })
  .use(rehypeShiki, {
    // GitHub Dark：背景 #24292e，token 配色柔和（蓝关键字/绿字符串/橙数字）。
    // 深色主题，代码块固定深色，明暗模式下都显示同一套，避免双主题切换的复杂度。
    theme: 'github-dark',
    // Shiki 会丢掉输入的 language-xxx 类，这里把语言写进 data-lang，
    // 供前端「头部语言标签」读取（否则前端只能显示 "text"）
    transformers: [
      {
        name: 'code-lang-attr',
        pre(hast) {
          const props = hast.properties || (hast.properties = {})
          props['data-lang'] = this.options.lang
        },
      },
    ],
  })
  .use(rehypeStringify)

/**
 * 将存储的正文内容渲染成 HTML 字符串。
 * 富文本（HTML）和 Markdown 渲染结果都会经过 sanitize-html 消毒，防止 XSS；
 * 随后对代码块做 Shiki 语法高亮（含行号、标点、双主题所需的标记结构）。
 */
export async function renderContent(content: string): Promise<string> {
  if (!content) return ''
  const raw = looksLikeHtml(content)
    ? content
    : ((await marked.parse(content, { async: true })) as string)
  // 动态 import：sanitize-html 是 CommonJS，静态导入会触发 Turbopack 解析错误
  const { default: sanitize } = await import('sanitize-html')
  const sanitized = sanitize(raw, SANITIZE_OPTIONS)
  // 没标语言的代码块兜底为 plaintext，确保也能被 Shiki 处理（拿到卡片样式/行号）
  const withLang = sanitized.replace(/<pre><code>/g, '<pre><code class="language-plaintext">')
  // 代码块语法高亮（高亮产物是固定 span，不会再引入用户输入，无需二次消毒）
  try {
    const file = await highlightProcessor.process(withLang)
    return String(file)
  } catch (e) {
    console.error('[renderContent] Shiki 高亮失败，回退到未高亮:', e)
    return sanitized
  }
}

/**
 * 从正文内容中提取纯文本摘要（用于自动 excerpt / SEO）。
 * 兼容 HTML（wangEditor）与 Markdown。
 */
export function excerptFromRichContent(content: string, max = 120): string {
  if (!content) return ''
  let text: string
  if (looksLikeHtml(content)) {
    // HTML → 纯文本：去标签，合并空白
    text = content
      .replace(/<style[\s\S]*?<\/style>/gi, '')
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/\s+/g, ' ')
      .trim()
  } else {
    // Markdown → 纯文本
    text = content
      .replace(/^#{1,6}\s+/gm, '')
      .replace(/```[\s\S]*?```/g, '')
      .replace(/!\[.*?\]\(.*?\)/g, '')
      .replace(/\[(.*?)\]\(.*?\)/g, '$1')
      .replace(/[*_`>~-]/g, '')
      .replace(/\n+/g, ' ')
      .trim()
  }
  return text.length > max ? text.slice(0, max) + '…' : text
}
