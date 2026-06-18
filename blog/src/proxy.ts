import { NextResponse, type NextRequest } from 'next/server'

// Next.js 16: proxy.ts（替代 middleware.ts）
// 在网络边界做路由保护：后台路由需要登录

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl

  // 保护后台路由：需要 session cookie
  if (pathname.startsWith('/admin') || pathname.startsWith('/api/admin')) {
    const token = req.cookies.get('session')?.value
    if (!token) {
      const url = req.nextUrl.clone()
      url.pathname = '/login'
      url.searchParams.set('redirect', pathname)
      return NextResponse.redirect(url)
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/admin/:path*', '/api/admin/:path*'],
}
