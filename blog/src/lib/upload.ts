import sharp from 'sharp'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import crypto from 'node:crypto'

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
const MAX_SIZE = (Number(process.env.MAX_UPLOAD_SIZE_MB) || 5) * 1024 * 1024

export interface UploadResult {
  url: string
  thumbUrl: string
  width: number
  height: number
}

export async function processUpload(file: File): Promise<UploadResult> {
  if (file.size > MAX_SIZE) {
    throw new UploadError('FILE_TOO_LARGE', `文件超过 ${process.env.MAX_UPLOAD_SIZE_MB ?? 5}MB 限制`)
  }
  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new UploadError('UNSUPPORTED_TYPE', '仅支持 jpg/png/webp/gif 格式')
  }

  const buf = Buffer.from(await file.arrayBuffer())
  const now = new Date()
  const ym = `${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, '0')}`
  const name = `${Date.now()}-${crypto.randomUUID().slice(0, 8)}`

  // 上传目录：开发期默认 public/uploads（可直接静态访问）；生产可用环境变量指向持久卷。
  // 注意 UPLOAD_DIR 在生产是绝对路径（/app/data/uploads），不能再用 path.join 拼到 cwd 下，
  // 否则 path.join('/app', '/app/data/uploads') 会变成 /app/app/data/uploads（写到卷外、nginx 找不到）。
  const uploadDir = process.env.UPLOAD_DIR ?? './public/uploads'
  const base = path.isAbsolute(uploadDir)
    ? uploadDir
    : path.join(process.cwd(), uploadDir.replace(/^\.\//, ''))
  const dir = path.join(base, ym)
  await mkdir(dir, { recursive: true })

  const meta = await sharp(buf).metadata()

  // 原图（限制最大宽度 1920）
  const full = await sharp(buf)
    .resize({ width: 1920, withoutEnlargement: true })
    .jpeg({ quality: 85 })
    .toBuffer()
  await writeFile(path.join(dir, `${name}.jpg`), full)

  // 缩略图（宽 400）
  const thumb = await sharp(buf)
    .resize({ width: 400 })
    .jpeg({ quality: 75 })
    .toBuffer()
  await writeFile(path.join(dir, `${name}-thumb.jpg`), thumb)

  // 返回的 URL 路径（经 public 或 nginx 服务）
  const publicBase = '/uploads'
  return {
    url: `${publicBase}/${ym}/${name}.jpg`,
    thumbUrl: `${publicBase}/${ym}/${name}-thumb.jpg`,
    width: meta.width ?? 0,
    height: meta.height ?? 0,
  }
}

export class UploadError extends Error {
  constructor(public code: string, message: string) {
    super(message)
  }
}
