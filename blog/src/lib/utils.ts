import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** 格式化日期为 YYYY.MM.DD */
export function formatDate(d: Date | string): string {
  const date = typeof d === 'string' ? new Date(d) : d
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${y}.${m}.${day}`
}

/** 格式化日期时间为 YYYY.MM.DD HH:MM */
export function formatDateTime(d: Date | string): string {
  const date = typeof d === 'string' ? new Date(d) : d
  const h = String(date.getHours()).padStart(2, '0')
  const min = String(date.getMinutes()).padStart(2, '0')
  return `${formatDate(date)} ${h}:${min}`
}

/** 从 Markdown/MDX 提取纯文本摘要（截断到指定长度） */
export function excerptFromContent(content: string, max = 120): string {
  const text = content
    .replace(/^#{1,6}\s+/gm, '')   // 标题标记
    .replace(/```[\s\S]*?```/g, '') // 代码块
    .replace(/!\[.*?\]\(.*?\)/g, '') // 图片
    .replace(/\[(.*?)\]\(.*?\)/g, '$1') // 链接保留文字
    .replace(/[*_`>~-]/g, '')       // 强调符号
    .replace(/\n+/g, ' ')
    .trim()
  return text.length > max ? text.slice(0, max) + '…' : text
}

/**
 * 把对象序列化为可安全嵌入 `<script>` 标签的 JSON 字符串。
 *
 * JSON.stringify 不转义 `<`/`>`/`&`，若值里含 `</script>` 会导致浏览器提前闭合
 * 脚本块，造成存储型 XSS（文章标题/摘要等用户可控内容会进入 JSON-LD）。
 * 这里把危险字符转成等价的 `\u00xx`，浏览器 JSON 解析时还原，HTML 解析器又
 * 不会识别为标签边界。同时处理 U+2028/2029（JS 行分隔符，JSON 合法但 JS 字符串非法）。
 */
export function safeScriptJson(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
}
