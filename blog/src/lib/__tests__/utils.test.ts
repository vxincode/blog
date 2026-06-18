import { expect, describe, it } from 'bun:test'
import { formatDate, formatDateTime, excerptFromContent } from '@/lib/utils'
import { makeSlug } from '@/lib/slug'
import { looksLikeHtml, excerptFromRichContent } from '@/lib/render'
import { calcReadingTime } from '@/lib/db/queries/posts'

// ==================== 日期格式化 ====================

describe('formatDate / formatDateTime', () => {
  it('格式化为 YYYY.MM.DD', () => {
    const d = new Date(2026, 5, 18, 14, 5) // 月份 0-based: 5 = 6月
    expect(formatDate(d)).toBe('2026.06.18')
  })

  it('格式化日期时间为 YYYY.MM.DD HH:MM（补零）', () => {
    const d = new Date(2026, 0, 3, 9, 7)
    expect(formatDateTime(d)).toBe('2026.01.03 09:07')
  })

  it('接受 ISO 字符串', () => {
    expect(formatDate('2026-12-25T00:00:00Z')).toMatch(/2026\.12\.2[45]/) // 受时区影响取 24/25
  })
})

// ==================== 摘要提取 ====================

describe('excerptFromContent (Markdown)', () => {
  it('去除 Markdown 标记保留正文', () => {
    const md = '# 标题\n\n这是**加粗**和`代码`还有[链接](http://x)。\n\n```\ncode block\n```'
    const out = excerptFromContent(md)
    expect(out).not.toContain('#')
    expect(out).not.toContain('**')
    expect(out).not.toContain('```')
    expect(out).toContain('链接')
    expect(out).toContain('加粗')
  })

  it('截断到指定长度并加省略号', () => {
    const long = 'a'.repeat(200)
    const out = excerptFromContent(long, 50)
    expect(out.length).toBe(51) // 50 + '…'
    expect(out.endsWith('…')).toBe(true)
  })

  it('短内容不截断', () => {
    expect(excerptFromContent('短文本', 50)).toBe('短文本')
  })

  it('空内容返回空', () => {
    expect(excerptFromContent('')).toBe('')
  })
})

describe('excerptFromRichContent (HTML)', () => {
  it('从 HTML 提取纯文本，去标签、反转义实体', () => {
    const html = '<p>Hello&nbsp;<strong>world</strong>&amp;<em>foo</em></p>'
    const out = excerptFromRichContent(html, 100)
    expect(out).not.toContain('<')
    expect(out).not.toContain('>')
    expect(out).toContain('Hello')
    expect(out).toContain('world')
    expect(out).toContain('&') // &amp; 还原
  })

  it('剥离 <script> / <style> 内容', () => {
    const html = '<style>.x{color:red}</style><script>alert(1)</script><p>正文</p>'
    const out = excerptFromRichContent(html, 100)
    expect(out).not.toContain('color')
    expect(out).not.toContain('alert')
    expect(out).toContain('正文')
  })

  it('HTML 空内容返回空', () => {
    expect(excerptFromRichContent('')).toBe('')
  })
})

// ==================== looksLikeHtml ====================

describe('looksLikeHtml', () => {
  it('识别块级 HTML 标签开头为 HTML', () => {
    expect(looksLikeHtml('<p>hello</p>')).toBe(true)
    expect(looksLikeHtml('<h1>title</h1>')).toBe(true)
    expect(looksLikeHtml('<div>x</div>')).toBe(true)
    expect(looksLikeHtml('<ul><li>a</li></ul>')).toBe(true)
  })

  it('wangEditor 空内容 <p><br></p> 识别为 HTML', () => {
    expect(looksLikeHtml('<p><br></p>')).toBe(true)
  })

  it('Markdown 不被误判为 HTML', () => {
    expect(looksLikeHtml('# 标题')).toBe(false)
    expect(looksLikeHtml('普通文本')).toBe(false)
    expect(looksLikeHtml('- 列表项')).toBe(false)
    expect(looksLikeHtml('**加粗**')).toBe(false)
  })

  it('空字符串/空白返回 false', () => {
    expect(looksLikeHtml('')).toBe(false)
    expect(looksLikeHtml('   ')).toBe(false)
  })

  it('<style> / <script> 开头也判定为 HTML（避免被误判为 Markdown 残留内容）', () => {
    expect(looksLikeHtml('<style>.x{}</style>')).toBe(true)
    expect(looksLikeHtml('<script>x</script>')).toBe(true)
  })
})

// ==================== 阅读时长 ====================

describe('calcReadingTime', () => {
  it('中文按 ~400 字/分钟计算', () => {
    const text = '字'.repeat(400) // 400 字 ≈ 1 分钟
    expect(calcReadingTime(text)).toBe(1)
    expect(calcReadingTime('字'.repeat(401))).toBe(2) // 向上取整
    expect(calcReadingTime('字'.repeat(800))).toBe(2)
    expect(calcReadingTime('字'.repeat(1200))).toBe(3)
  })

  it('HTML 内容先去标签再计字数', () => {
    const html = '<p>' + '字'.repeat(400) + '</p>' // 标签不计入
    expect(calcReadingTime(html)).toBe(1)
  })

  it('剥离 <script>/<style> 不计入', () => {
    const html = '<style>' + 'a'.repeat(1000) + '</style>' + '字'.repeat(400)
    expect(calcReadingTime(html)).toBe(1)
  })

  it('极短内容至少 1 分钟', () => {
    expect(calcReadingTime('hi')).toBe(1)
    expect(calcReadingTime('')).toBe(1) // max(1, 0) = 1
  })
})

// ==================== slug 生成 ====================

describe('makeSlug', () => {
  it('slugify：小写、空格转连字符、去特殊字符', () => {
    expect(makeSlug('Hello World')).toBe('hello-world')
    expect(makeSlug('My Post Title!')).toBe('my-post-title')
    expect(makeSlug('  multiple   spaces  ')).toBe('multiple-spaces')
  })

  it('中文等非拉丁字符 slugify 后为空 → 用 fallback', () => {
    // slugify strict 模式下中文被移除
    expect(makeSlug('中文标题', 'fallback-slug')).toBe('fallback-slug')
  })

  it('无 fallback 时用时间戳兜底（非空保证）', () => {
    const s = makeSlug('中文')
    expect(s).toMatch(/^item-\d+$/)
    expect(s.length).toBeGreaterThan(5)
  })

  it('混合中英文保留英文部分', () => {
    expect(makeSlug('React 入门指南')).toBe('react')
  })
})
