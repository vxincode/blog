'use client'

/**
 * 富文本编辑器组件（基于 wangEditor-next）
 *
 * 设计要点：
 * - 通过 `<input type="hidden">` 将 HTML 内容提交到表单，沿用现有 Server Action 链路。
 * - 图片上传走 `/api/upload`，返回的 url 直接插入到编辑器。
 * - 仅浏览器运行（wangEditor 依赖 DOM），所以通过 useEffect 动态 import，避免 SSR 报错。
 */
import { useState, useRef, useEffect } from 'react'
// wangEditor 样式表在客户端一并引入
import '@wangeditor-next/editor/dist/css/style.css'

// wangEditor 内部类型复杂且未完全导出，这里只用到的最小子集
type IDomEditor = {
  getHtml: () => string
  destroy?: () => void
}

interface RichTextEditorProps {
  /** 表单字段名，作为 hidden input 的 name 提交 */
  name: string
  /** 初始 HTML 内容（编辑模式回填） */
  initialValue?: string
  /** 编辑器高度（px） */
  height?: number
  /** 占位提示 */
  placeholder?: string
}

export default function RichTextEditor({
  name,
  initialValue = '',
  height = 500,
  placeholder = '开始书写…',
}: RichTextEditorProps) {
  const [Editor, setEditor] = useState<React.ComponentType<Record<string, unknown>> | null>(null)
  const [Toolbar, setToolbar] = useState<React.ComponentType<Record<string, unknown>> | null>(null)
  const [editor, setEditorInst] = useState<IDomEditor | null>(null)
  const [html, setHtml] = useState(initialValue)
  const containerRef = useRef<HTMLDivElement>(null)

  // 仅在浏览器侧动态加载编辑器组件，避免 SSR 访问 DOM
  useEffect(() => {
    let cancelled = false
    import('@wangeditor-next/editor-for-react').then((mod) => {
      if (cancelled) return
      setEditor(() => mod.Editor as unknown as React.ComponentType<Record<string, unknown>>)
      setToolbar(() => mod.Toolbar as unknown as React.ComponentType<Record<string, unknown>>)
    })
    return () => {
      cancelled = true
    }
  }, [])

  // 及时销毁 editor，避免重复挂载/内存泄漏
  useEffect(() => {
    return () => {
      if (editor && typeof editor.destroy === 'function') {
        editor.destroy()
      }
    }
  }, [editor])

  const editorConfig = {
    placeholder,
    autoFocus: false,
    MENU_CONF: {
      // 图片上传：复用站点统一上传接口
      uploadImage: {
        async customUpload(file: File, insertFn: (url: string, alt?: string, href?: string) => void) {
          try {
            const fd = new FormData()
            fd.append('file', file)
            const res = await fetch('/api/upload', { method: 'POST', body: fd })
            const json = await res.json()
            if (!res.ok || !json.success) {
              throw new Error(json?.error?.message ?? '上传失败')
            }
            insertFn(json.data.url, file.name.replace(/\.[^.]+$/, ''), json.data.url)
          } catch (err) {
            alert(err instanceof Error ? err.message : '图片上传失败')
          }
        },
      },
    },
  }

  return (
    <div ref={containerRef} className="overflow-hidden rounded-md border border-border">
      {/* 隐藏字段：提交时作为表单值发送 */}
      <input type="hidden" name={name} value={html} />

      {Editor && Toolbar ? (
        <>
          <Toolbar
            editor={editor}
            defaultConfig={{}}
            mode="default"
            style={{ borderBottom: '1px solid var(--border)' }}
          />
          <Editor
            defaultConfig={editorConfig}
            value={html}
            onCreated={(e: IDomEditor) => setEditorInst(e)}
            onChange={(e: IDomEditor) => setHtml(e.getHtml())}
            mode="default"
            style={{ height, overflowY: 'hidden' }}
          />
        </>
      ) : (
        <div style={{ height }} className="flex items-center justify-center text-sm text-muted-foreground">
          编辑器加载中…
        </div>
      )}
    </div>
  )
}
