import { expect, describe, it } from 'bun:test'
import { safeScriptJson } from '@/lib/utils'
import { safeUrl, setupSchema, loginSchema, changePasswordSchema } from '@/lib/validators/auth'

// ==================== safeScriptJson：JSON-LD 注入防护 ====================

describe('safeScriptJson', () => {
  it('转义 </script> 防止闭合脚本块（存储型 XSS 根因）', () => {
    const malicious = { title: '</script><script>alert(1)</script>' }
    const out = safeScriptJson(malicious)
    // 不应出现字面的 </script>，浏览器不会识别为标签边界
    expect(out).not.toContain('</script>')
    expect(out).not.toContain('<script>')
    // 反序列化后内容应还原（JSON 解析 \u003c 回 <）
    expect(JSON.parse(out).title).toBe('</script><script>alert(1)</script>')
  })

  it('转义 < > & 与 U+2028/2029（JS 行分隔符）', () => {
    const out = safeScriptJson({ a: '<x>', b: 'a&b', c: 'line1\u2028line2\u2029line3' })
    expect(out).toContain('\\u003c')
    expect(out).toContain('\\u003e')
    expect(out).toContain('\\u0026')
    expect(out).toContain('\\u2028')
    expect(out).toContain('\\u2029')
    // 还原正确
    const parsed = JSON.parse(out)
    expect(parsed.a).toBe('<x>')
    expect(parsed.b).toBe('a&b')
    expect(parsed.c).toBe('line1\u2028line2\u2029line3')
  })

  it('普通对象不受影响', () => {
    const out = safeScriptJson({ '@type': 'BlogPosting', headline: '正常标题' })
    expect(JSON.parse(out)).toEqual({ '@type': 'BlogPosting', headline: '正常标题' })
  })

  it('处理 null / 数字 / 嵌套', () => {
    expect(JSON.parse(safeScriptJson(null))).toBeNull()
    expect(JSON.parse(safeScriptJson(42))).toBe(42)
    expect(JSON.parse(safeScriptJson({ n: { m: [1, '<a>'] } })).n.m).toEqual([1, '<a>'])
  })
})

// ==================== safeUrl：scheme 限制 ====================

describe('safeUrl', () => {
  it('接受 http/https/mailto', () => {
    expect(safeUrl.safeParse('https://example.com').success).toBe(true)
    expect(safeUrl.safeParse('http://example.com/path?q=1').success).toBe(true)
    expect(safeUrl.safeParse('mailto:a@b.com').success).toBe(true)
  })

  it('拒绝 javascript: scheme（XSS）', () => {
    expect(safeUrl.safeParse('javascript:alert(1)').success).toBe(false)
    expect(safeUrl.safeParse('JavaScript:alert(1)').success).toBe(false) // 大小写
  })

  it('拒绝 data: scheme（SVG XSS / 追踪）', () => {
    expect(safeUrl.safeParse('data:image/svg+xml,<svg onload=alert(1)>').success).toBe(false)
    expect(safeUrl.safeParse('data:text/html,<script>').success).toBe(false)
  })

  it('拒绝 vbscript: / file: 等其他 scheme', () => {
    expect(safeUrl.safeParse('vbscript:msgbox(1)').success).toBe(false)
    expect(safeUrl.safeParse('file:///etc/passwd').success).toBe(false)
  })

  it('空字符串通过（业务层转 null）', () => {
    expect(safeUrl.safeParse('').success).toBe(true)
  })

  it('拒绝非 URL 字符串', () => {
    expect(safeUrl.safeParse('not a url').success).toBe(false)
    expect(safeUrl.safeParse('example.com').success).toBe(false) // 无 scheme
  })

  it('拒绝超长 URL（>500）', () => {
    expect(safeUrl.safeParse('https://example.com/' + 'a'.repeat(500)).success).toBe(false)
  })
})

// ==================== 密码/认证 schema ====================

describe('setupSchema', () => {
  const validBase = {
    siteName: '我的博客',
    username: 'admin',
    email: 'a@b.com',
    password: 'password1',
    confirmPassword: 'password1',
  }

  it('合法输入通过', () => {
    expect(setupSchema.safeParse(validBase).success).toBe(true)
  })

  it('用户名格式：仅字母数字下划线，≥3 字符', () => {
    expect(setupSchema.safeParse({ ...validBase, username: 'ab' }).success).toBe(false) // 太短
    expect(setupSchema.safeParse({ ...validBase, username: 'a-b' }).success).toBe(false) // 含连字符
    expect(setupSchema.safeParse({ ...validBase, username: 'a b' }).success).toBe(false) // 含空格
    expect(setupSchema.safeParse({ ...validBase, username: 'user_01' }).success).toBe(true)
  })

  it('密码强度：≥8 位 + 含字母 + 含数字', () => {
    expect(setupSchema.safeParse({ ...validBase, password: 'short1', confirmPassword: 'short1' }).success).toBe(false) // <8
    expect(setupSchema.safeParse({ ...validBase, password: '12345678', confirmPassword: '12345678' }).success).toBe(false) // 无字母
    expect(setupSchema.safeParse({ ...validBase, password: 'abcdefgh', confirmPassword: 'abcdefgh' }).success).toBe(false) // 无数字
  })

  it('两次密码必须一致', () => {
    const r = setupSchema.safeParse({ ...validBase, confirmPassword: 'different1' })
    expect(r.success).toBe(false)
    if (!r.success) {
      expect(r.error.flatten().fieldErrors.confirmPassword).toBeDefined()
    }
  })

  it('honeypot 字段允许存在（可选）', () => {
    expect(setupSchema.safeParse({ ...validBase, website: '' }).success).toBe(true)
    expect(setupSchema.safeParse({ ...validBase, website: 'spam' }).success).toBe(true) // schema 不拦，业务层判断
  })
})

describe('loginSchema', () => {
  it('用户名密码非空即可', () => {
    expect(loginSchema.safeParse({ username: 'admin', password: 'any' }).success).toBe(true)
    expect(loginSchema.safeParse({ username: '', password: 'x' }).success).toBe(false)
    expect(loginSchema.safeParse({ username: 'admin', password: '' }).success).toBe(false)
  })
})

describe('changePasswordSchema', () => {
  it('新密码需满足强度', () => {
    expect(changePasswordSchema.safeParse({ currentPassword: 'old', newPassword: 'newpass1' }).success).toBe(true)
    expect(changePasswordSchema.safeParse({ currentPassword: 'old', newPassword: 'weak' }).success).toBe(false)
  })
})
