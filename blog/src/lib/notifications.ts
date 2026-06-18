/**
 * 内置邮件通知（原 smtp-mailer 插件的能力内置化）。
 *
 * 配置走环境变量：SMTP_HOST / SMTP_PORT / SMTP_USER / SMTP_PASSWORD /
 * SMTP_FROM / SMTP_FROM_NAME / SMTP_SECURE / SMTP_NOTIFY_TO。
 * 未配置 SMTP_HOST 时所有通知静默跳过（no-op），不影响业务流程。
 * 通知接收邮箱优先级：SMTP_NOTIFY_TO > 站点设置 socialLinks.email。
 *
 * 所有 notify* 均为 fire-and-forget：调用方应 .catch(()=>{}) 包裹。
 */
import nodemailer from 'nodemailer'
import { db } from '@/lib/db'
import { siteSettings, posts } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'

const APP_URL = process.env.APP_URL ?? 'http://localhost:3000'

/** SMTP 是否已配置（host 非空） */
export function isMailConfigured(): boolean {
  return !!process.env.SMTP_HOST?.trim()
}

let transporter: nodemailer.Transporter | null = null
function getTransporter(): nodemailer.Transporter | null {
  if (!isMailConfigured()) return null
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST!,
      port: Number(process.env.SMTP_PORT) || 465,
      secure: (process.env.SMTP_SECURE ?? 'true') !== 'false',
      auth: process.env.SMTP_USER
        ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD ?? '' }
        : undefined,
    })
  }
  return transporter
}

function fromAddress(): string {
  const fromEmail = process.env.SMTP_FROM
  const fromName = process.env.SMTP_FROM_NAME
  if (fromEmail) return `${fromName || '博客'} <${fromEmail}>`
  return process.env.SMTP_USER ?? ''
}

/** 发送邮件；未配置 SMTP 时静默跳过 */
export async function sendMail(to: string, subject: string, html: string): Promise<void> {
  const t = getTransporter()
  if (!t) return
  await t.sendMail({ from: fromAddress(), to, subject, html })
}

/** 读取站点通知目标与站名：SMTP_NOTIFY_TO > 站点设置 socialLinks.email */
async function getSiteNotifyInfo(): Promise<{ siteName: string; notifyTo: string | null }> {
  const [row] = await db
    .select({ siteName: siteSettings.siteName, socialLinks: siteSettings.socialLinks })
    .from(siteSettings)
    .where(eq(siteSettings.id, 1))
    .limit(1)
  const siteEmail = (row?.socialLinks as { email?: string } | null)?.email ?? null
  const notifyTo = process.env.SMTP_NOTIFY_TO?.trim() || siteEmail
  return { siteName: row?.siteName ?? '我的博客', notifyTo: notifyTo ?? null }
}

async function getPostInfo(postId: string): Promise<{ title: string; slug: string }> {
  const [post] = await db
    .select({ title: posts.title, slug: posts.slug })
    .from(posts)
    .where(eq(posts.id, postId))
    .limit(1)
  return { title: post?.title ?? '未知文章', slug: post?.slug ?? '' }
}

// ==================== 邮件模板（迁自原 smtp-mailer/templates.ts） ====================

function wrap(content: string): string {
  return `<!DOCTYPE html>
<html lang="zh-CN">
<body style="margin:0;padding:0;background:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:24px 0;">
    <tr><td align="center">
      <table width="560" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:8px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,0.08);">
        <tr><td style="padding:24px 32px 8px;">
          <h2 style="margin:0;font-size:18px;font-weight:600;color:#18181b;">${content.match(/<h2[^>]*>([\s\S]*?)<\/h2>/)?.[1] ?? '通知'}</h2>
        </td></tr>
        <tr><td style="padding:0 32px 32px;font-size:14px;line-height:1.7;color:#3f3f46;">
          ${content.replace(/<h2[^>]*>[\s\S]*?<\/h2>/, '')}
        </td></tr>
        <tr><td style="padding:16px 32px;background:#f4f4f5;font-size:12px;color:#a1a1aa;text-align:center;">
          此邮件由博客系统自动发送，请勿回复。
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`
}

function newCommentMail(siteName: string, postTitle: string, postUrl: string, nickname: string, content: string, status: string): string {
  const statusLabel = status === 'approved' ? '已自动通过' : '待审核'
  return wrap(`
    <h2>新评论通知</h2>
    <p><strong>${siteName}</strong> 收到了一条新评论：</p>
    <blockquote style="margin:16px 0;padding:12px 16px;background:#f4f4f5;border-left:3px solid #d4d4d8;border-radius:4px;">
      <p style="margin:0 0 8px;font-size:13px;color:#71717a;">${nickname} · ${statusLabel}</p>
      <p style="margin:0;white-space:pre-wrap;">${content}</p>
    </blockquote>
    <p>文章：《<a href="${postUrl}" style="color:#2563eb;text-decoration:none;">${postTitle}</a>》</p>
    <p><a href="${postUrl}#comments" style="display:inline-block;padding:8px 20px;background:#18181b;color:#fff;text-decoration:none;border-radius:4px;font-size:13px;">查看评论</a></p>
  `)
}

function replyNotificationMail(siteName: string, postTitle: string, postUrl: string, parentContent: string, replyNickname: string, replyContent: string): string {
  return wrap(`
    <h2>你的评论收到了新回复</h2>
    <p>你在《<a href="${postUrl}" style="color:#2563eb;text-decoration:none;">${postTitle}</a>》中的评论收到了新回复：</p>
    <blockquote style="margin:12px 0;padding:10px 16px;background:#f4f4f5;border-left:3px solid #d4d4d8;border-radius:4px;font-size:13px;color:#71717a;">
      ${parentContent}
    </blockquote>
    <p style="margin:0 0 4px;font-size:13px;color:#71717a;"><strong>${replyNickname}</strong> 回复：</p>
    <blockquote style="margin:0 0 16px;padding:12px 16px;background:#dbeafe;border-left:3px solid #2563eb;border-radius:4px;">
      <p style="margin:0;white-space:pre-wrap;">${replyContent}</p>
    </blockquote>
    <p><a href="${postUrl}#comments" style="display:inline-block;padding:8px 20px;background:#18181b;color:#fff;text-decoration:none;border-radius:4px;font-size:13px;">查看完整讨论</a></p>
  `)
}

function newGuestbookMail(siteName: string, guestbookUrl: string, nickname: string, content: string): string {
  return wrap(`
    <h2>新留言通知</h2>
    <p><strong>${siteName}</strong> 收到了一条新留言：</p>
    <blockquote style="margin:16px 0;padding:12px 16px;background:#f4f4f5;border-left:3px solid #d4d4d8;border-radius:4px;">
      <p style="margin:0 0 8px;font-size:13px;color:#71717a;">${nickname}</p>
      <p style="margin:0;white-space:pre-wrap;">${content}</p>
    </blockquote>
    <p><a href="${guestbookUrl}" style="color:#2563eb;text-decoration:none;">前往留言板查看 →</a></p>
  `)
}

function newFriendRequestMail(siteName: string, adminUrl: string, name: string, url: string, email: string): string {
  return wrap(`
    <h2>新友邻申请</h2>
    <p><strong>${siteName}</strong> 收到了一份新的友邻申请：</p>
    <table style="margin:16px 0;font-size:14px;">
      <tr><td style="padding:4px 16px 4px 0;color:#71717a;">站点名称</td><td><strong>${name}</strong></td></tr>
      <tr><td style="padding:4px 16px 4px 0;color:#71717a;">网址</td><td><a href="${url}" style="color:#2563eb;text-decoration:none;">${url}</a></td></tr>
      ${email ? `<tr><td style="padding:4px 16px 4px 0;color:#71717a;">邮箱</td><td>${email}</td></tr>` : ''}
    </table>
    <p><a href="${adminUrl}" style="display:inline-block;padding:8px 20px;background:#18181b;color:#fff;text-decoration:none;border-radius:4px;font-size:13px;">前往审核</a></p>
  `)
}

// ==================== 高层通知 helper ====================

interface CommentLike {
  postId?: string | null
  nickname?: string | null
  content?: string | null
  isAdmin?: boolean | null
}
interface ParentLike extends CommentLike {
  email?: string | null
}

/** 新评论 → 通知博主（博主自己的评论跳过） */
export async function notifyNewComment(comment: CommentLike & { status?: string }): Promise<void> {
  if (!isMailConfigured()) return
  if (comment.isAdmin) return
  const { siteName, notifyTo } = await getSiteNotifyInfo()
  if (!notifyTo || !comment.postId) return
  const post = await getPostInfo(comment.postId)
  const postUrl = `${APP_URL}/articles/${post.slug}`
  const subject = `[${siteName}] 新评论：${post.title}`
  const html = newCommentMail(
    siteName,
    post.title,
    postUrl,
    comment.nickname ?? '匿名',
    comment.content ?? '',
    comment.status ?? 'pending',
  )
  await sendMail(notifyTo, subject, html)
}

/** 评论审核通过 → 通知父评论作者（无邮箱 / 博主自己 / 无父评论则跳过） */
export async function notifyCommentApproved(comment: CommentLike, parent: ParentLike | null): Promise<void> {
  if (!isMailConfigured()) return
  if (!parent || !parent.email || parent.isAdmin) return
  const postId = (comment.postId ?? parent.postId) as string
  if (!postId) return
  const post = await getPostInfo(postId)
  const { siteName } = await getSiteNotifyInfo()
  const postUrl = `${APP_URL}/articles/${post.slug}`
  const subject = `[${siteName}] 你的评论收到了新回复`
  const html = replyNotificationMail(
    siteName,
    post.title,
    postUrl,
    parent.content ?? '',
    comment.nickname ?? '匿名',
    comment.content ?? '',
  )
  await sendMail(parent.email, subject, html)
}

/** 新留言 → 通知博主 */
export async function notifyNewGuestbook(message: { nickname: string; content: string }): Promise<void> {
  if (!isMailConfigured()) return
  const { siteName, notifyTo } = await getSiteNotifyInfo()
  if (!notifyTo) return
  const subject = `[${siteName}] 新留言`
  const html = newGuestbookMail(siteName, `${APP_URL}/guestbook`, message.nickname, message.content)
  await sendMail(notifyTo, subject, html)
}

/** 新友邻申请 → 通知博主 */
export async function notifyNewFriendRequest(request: {
  name: string
  url: string
  email?: string | null
}): Promise<void> {
  if (!isMailConfigured()) return
  const { siteName, notifyTo } = await getSiteNotifyInfo()
  if (!notifyTo) return
  const subject = `[${siteName}] 新友邻申请：${request.name}`
  const html = newFriendRequestMail(
    siteName,
    `${APP_URL}/admin/friends`,
    request.name,
    request.url,
    request.email ?? '',
  )
  await sendMail(notifyTo, subject, html)
}
