import { z } from 'zod'

// 引导初始化
export const setupSchema = z.object({
  siteName: z.string().min(1, '站名不能为空').max(100),
  siteDescription: z.string().max(500).optional().or(z.literal('')),
  username: z
    .string()
    .min(3, '用户名至少 3 个字符')
    .max(50)
    .regex(/^[a-zA-Z0-9_]+$/, '用户名只能包含字母、数字、下划线'),
  email: z.string().email('邮箱格式不正确').max(100),
  password: z
    .string()
    .min(8, '密码至少 8 位')
    .max(128)
    .regex(/[a-zA-Z]/, '密码需包含字母')
    .regex(/[0-9]/, '密码需包含数字'),
  confirmPassword: z.string(),
  // Honeypot（应为空）
  website: z.string().optional(),
}).refine((d) => d.password === d.confirmPassword, {
  message: '两次输入的密码不一致',
  path: ['confirmPassword'],
})

// 登录
export const loginSchema = z.object({
  username: z.string().min(1, '请输入用户名').max(50),
  password: z.string().min(1, '请输入密码'),
  website: z.string().optional(), // Honeypot
})

// 修改密码
export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z
    .string()
    .min(8, '密码至少 8 位')
    .regex(/[a-zA-Z]/, '密码需包含字母')
    .regex(/[0-9]/, '密码需包含数字'),
})

// 更新个人资料
export const profileSchema = z.object({
  name: z.string().max(100).optional().or(z.literal('')),
  email: z.string().email().max(100).optional().or(z.literal('')),
  avatar: z.string().optional().or(z.literal('')),
  bio: z.string().max(500).optional().or(z.literal('')),
})

export type SetupInput = z.infer<typeof setupSchema>
export type LoginInput = z.infer<typeof loginSchema>
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>
export type ProfileInput = z.infer<typeof profileSchema>
