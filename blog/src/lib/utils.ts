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
