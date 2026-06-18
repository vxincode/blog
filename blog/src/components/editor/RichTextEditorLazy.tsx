'use client'

/**
 * 用 next/dynamic 包一层 RichTextEditor，禁用 SSR。
 * 在 Server Component / 表单中直接使用这个组件即可。
 */
import dynamic from 'next/dynamic'

const RichTextEditor = dynamic(() => import('./RichTextEditor'), {
  ssr: false,
  loading: () => (
    <div style={{ height: 500 }} className="flex items-center justify-center rounded-md border border-border text-sm text-muted-foreground">
      编辑器加载中…
    </div>
  ),
})

export default RichTextEditor
