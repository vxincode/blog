import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { processUpload, UploadError } from '@/lib/upload'

// POST /api/upload —— 图片上传（需管理员）
export async function POST(req: Request) {
  const user = await getCurrentUser()
  if (!user || user.role !== 'admin') {
    return NextResponse.json(
      { success: false, error: { code: 'UNAUTHORIZED', message: '未登录' } },
      { status: 401 },
    )
  }

  const formData = await req.formData().catch(() => null)
  if (!formData) {
    return NextResponse.json(
      { success: false, error: { code: 'VALIDATION_ERROR', message: '请上传文件' } },
      { status: 400 },
    )
  }

  const file = formData.get('file')
  if (!(file instanceof File)) {
    return NextResponse.json(
      { success: false, error: { code: 'NO_FILE', message: '未找到文件' } },
      { status: 400 },
    )
  }

  try {
    const data = await processUpload(file)
    return NextResponse.json({ success: true, data })
  } catch (e) {
    if (e instanceof UploadError) {
      const status = e.code === 'FILE_TOO_LARGE' ? 413 : e.code === 'UNSUPPORTED_TYPE' ? 415 : 400
      return NextResponse.json({ success: false, error: { code: e.code, message: e.message } }, { status })
    }
    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: '上传失败' } },
      { status: 500 },
    )
  }
}
