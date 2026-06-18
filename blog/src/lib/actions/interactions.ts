'use server'

import { z } from 'zod'
import { db } from '@/lib/db'
import { guestbookMessages, friendRequests, comments } from '@/lib/db/schema'
import { revalidatePath } from 'next/cache'
import crypto from 'node:crypto'
import { getCurrentUser } from '@/lib/auth'
import { notifyNewGuestbook, notifyNewFriendRequest, notifyNewComment } from '@/lib/notifications'
import { invalidate } from '@/lib/cache'

function ipHash(ip: string): string {
  const salt = process.env.SESSION_SECRET ?? 'salt'
  return crypto.createHash('sha256').update(ip + salt).digest('hex')
}

// ==================== 留言 ====================

const guestbookSchema = z.object({
  nickname: z.string().min(1, '昵称不能为空').max(50),
  email: z.string().email('邮箱格式不正确').max(100).optional().or(z.literal('')),
  content: z.string().min(1, '内容不能为空').max(500, '留言不超过 500 字'),
  website: z.string().optional(), // Honeypot
})

export async function submitGuestbook(formData: FormData) {
  // Honeypot
  if (formData.get('website')) {
    return { success: true, message: '留言已提交，审核后将显示' }
  }

  const parsed = guestbookSchema.safeParse({
    nickname: formData.get('nickname'),
    email: formData.get('email'),
    content: formData.get('content'),
    website: formData.get('website'),
  })

  if (!parsed.success) {
    return { success: false, error: parsed.error.flatten().fieldErrors }
  }

  await db.insert(guestbookMessages).values({
    nickname: parsed.data.nickname,
    email: parsed.data.email || null,
    content: parsed.data.content,
    status: 'pending',
  })

  // fire-and-forget：内置邮件通知
  notifyNewGuestbook({
    nickname: parsed.data.nickname,
    content: parsed.data.content,
  }).catch(() => {})

  revalidatePath('/guestbook')
  return { success: true, message: '留言已提交，审核后将显示' }
}

// ==================== 友邻申请 ====================

const friendRequestSchema = z.object({
  name: z.string().min(1, '名称不能为空').max(100),
  url: z.string().url('请输入有效的网址').max(500),
  avatar: z.string().url().optional().or(z.literal('')),
  description: z.string().max(200).optional().or(z.literal('')),
  email: z.string().email().max(100).optional().or(z.literal('')),
  website: z.string().optional(), // Honeypot
})

export async function submitFriendRequest(formData: FormData) {
  if (formData.get('website')) {
    return { success: true, message: '申请已提交，等待审核' }
  }

  const parsed = friendRequestSchema.safeParse({
    name: formData.get('name'),
    url: formData.get('url'),
    avatar: formData.get('avatar'),
    description: formData.get('description'),
    email: formData.get('email'),
    website: formData.get('website'),
  })

  if (!parsed.success) {
    return { success: false, error: parsed.error.flatten().fieldErrors }
  }

  await db.insert(friendRequests).values({
    name: parsed.data.name,
    url: parsed.data.url,
    avatar: parsed.data.avatar || null,
    description: parsed.data.description || null,
    email: parsed.data.email || null,
    status: 'pending',
  })

  notifyNewFriendRequest({
    name: parsed.data.name,
    url: parsed.data.url,
    email: parsed.data.email || null,
  }).catch(() => {})

  return { success: true, message: '申请已提交，等待审核' }
}

// ==================== 文章评论 ====================

const commentSchema = z.object({
  postId: z.string().min(1, '缺少文章'),
  parentId: z.string().optional().or(z.literal('')),
  nickname: z.string().min(1, '昵称不能为空').max(50),
  email: z.string().email('邮箱格式不正确').max(100).optional().or(z.literal('')),
  content: z.string().min(1, '内容不能为空').max(500, '评论不超过 500 字'),
  website: z.string().optional(), // Honeypot
})

export async function submitComment(formData: FormData) {
  // Honeypot
  if (formData.get('website')) {
    return { success: true, message: '评论已提交，审核后将显示' }
  }

  // FormData.get 对不存在的字段返回 null，统一转成 undefined 供 zod optional 处理
  const get = (key: string): string | undefined => {
    const v = formData.get(key)
    return v === null ? undefined : String(v)
  }

  const parsed = commentSchema.safeParse({
    postId: get('postId'),
    parentId: get('parentId'),
    nickname: get('nickname'),
    email: get('email'),
    content: get('content'),
    website: get('website'),
  })

  if (!parsed.success) {
    console.error('[submitComment] failed:', parsed.error.flatten().fieldErrors)
    return { success: false, error: parsed.error.flatten().fieldErrors }
  }

  const d = parsed.data
  // 博主登录后评论：免审核、标记 isAdmin
  const user = await getCurrentUser()
  const isAdmin = !!user && user.role === 'admin'

  await db.insert(comments).values({
    postId: d.postId,
    parentId: d.parentId || null,
    nickname: isAdmin ? (user!.name ?? user!.username) : d.nickname,
    email: d.email || null,
    content: d.content,
    status: isAdmin ? 'approved' : 'pending',
    isAdmin,
  })

  notifyNewComment({
    postId: d.postId,
    nickname: isAdmin ? (user!.name ?? user!.username) : d.nickname,
    content: d.content,
    isAdmin,
    status: isAdmin ? 'approved' : 'pending',
  }).catch(() => {})

  revalidatePath('/articles/[slug]', 'page')
  // 博主评论免审核直接通过，需让前台评论缓存失效；普通访客评论为 pending，不影响公开列表
  if (isAdmin) {
    await invalidate('comments')
  }
  return {
    success: true,
    message: isAdmin ? '回复已发布' : '评论已提交，审核后将显示',
  }
}
