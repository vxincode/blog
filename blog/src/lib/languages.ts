/**
 * 语言代码 → 友好显示名映射。
 *
 * wangEditor / Shiki 存储的语言标识（如 `js`、`py`、`ts`）会显示在代码块头部，
 * 直接显示原始码不友好（`js` 不如 `JavaScript`）。这里覆盖常见语言，未命中原样返回。
 * 显示名优先用该语言社区的惯用大小写（JavaScript 而非 JAVASCRIPT）。
 */
const LANGUAGE_NAMES: Record<string, string> = {
  // 前端
  js: 'JavaScript',
  javascript: 'JavaScript',
  ts: 'TypeScript',
  typescript: 'TypeScript',
  jsx: 'JSX',
  tsx: 'TSX',
  vue: 'Vue',
  html: 'HTML',
  xml: 'XML',
  svg: 'SVG',
  css: 'CSS',
  scss: 'SCSS',
  sass: 'Sass',
  less: 'Less',
  json: 'JSON',
  yaml: 'YAML',
  yml: 'YAML',
  toml: 'TOML',
  // 后端
  py: 'Python',
  python: 'Python',
  go: 'Go',
  golang: 'Go',
  rust: 'Rust',
  rs: 'Rust',
  java: 'Java',
  kt: 'Kotlin',
  kotlin: 'Kotlin',
  scala: 'Scala',
  groovy: 'Groovy',
  php: 'PHP',
  ruby: 'Ruby',
  rb: 'Ruby',
  c: 'C',
  cpp: 'C++',
  'c++': 'C++',
  csharp: 'C#',
  cs: 'C#',
  'c#': 'C#',
  objc: 'Objective-C',
  swift: 'Swift',
  dart: 'Dart',
  // 脚本 / Shell
  shell: 'Shell',
  sh: 'Shell',
  bash: 'Bash',
  zsh: 'Zsh',
  fish: 'Fish',
  bat: 'Batch',
  powershell: 'PowerShell',
  ps1: 'PowerShell',
  // 数据 / 查询
  sql: 'SQL',
  graphql: 'GraphQL',
  gql: 'GraphQL',
  // 系统 / 配置
  dockerfile: 'Dockerfile',
  docker: 'Dockerfile',
  makefile: 'Makefile',
  nginx: 'Nginx',
  ini: 'INI',
  conf: 'Config',
  // 其他
  md: 'Markdown',
  markdown: 'Markdown',
  text: 'Text',
  plaintext: 'Text',
  txt: 'Text',
  diff: 'Diff',
  dockercompose: 'Docker Compose',
}

/**
 * 取语言的友好显示名。
 * @param lang 原始语言码（如 `js`、`language-js`、`typescript`），可为空
 * @returns 友好名，未匹配则原样返回（去 language- 前缀），全空返回 'Text'
 */
export function getLanguageName(lang?: string | null): string {
  if (!lang) return 'Text'
  // 兼容传入 `language-js` 或 `lang-js` 等带前缀形式
  const normalized = lang.replace(/^(language-|lang-)/i, '').toLowerCase().trim()
  if (!normalized) return 'Text'
  return LANGUAGE_NAMES[normalized] ?? normalized
}
