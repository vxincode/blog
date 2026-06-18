#!/usr/bin/env bash
# 端到端验证运行时 Shiki 代码高亮：插临时文章 → 渲染 → 检查 → 清理
set -uo pipefail
SLUG="code-highlight-test"

echo "=== 插入临时测试文章（含 TS 代码块）==="
docker exec -i blog-postgres psql -U blog -d blog <<SQL
INSERT INTO post (title, slug, content, status, published_at)
VALUES ('代码高亮测试', '$SLUG', E'<pre><code class=\"language-typescript\">const x: number = 42\nfunction add(a: number, b: number) {\n  return a + b\n}</code></pre>', 'published', now())
ON CONFLICT (slug) DO UPDATE SET content = EXCLUDED.content, published_at = now();
SQL

sleep 1
echo "=== 渲染该文章（触发运行时 Shiki）==="
curl -sS "https://www.moecx.com/articles/$SLUG" > /tmp/cd.html
echo "  HTTP 行数: $(wc -l < /tmp/cd.html)"
echo "  shiki 高亮块: $(grep -c 'class="shiki' /tmp/cd.html)"
echo "  行包裹 .line: $(grep -o 'class="line"' /tmp/cd.html | wc -l) 处"
echo "  双主题变量 --shiki-light: $(grep -o -- '--shiki-light' /tmp/cd.html | wc -l) 处"
echo "  抽查 token(关键字/类型): $(grep -oE 'D73A49|F97583|6F42C1|005CC5' /tmp/cd.html | sort -u | wc -l) 种颜色"

echo "=== 清理：删测试文章 + 清相关缓存 ==="
docker exec blog-postgres psql -U blog -d blog -tc "DELETE FROM post WHERE slug='$SLUG';" 2>&1 | tail -1
docker exec blog-redis redis-cli DEL \
  "blog:posts:by-slug:$SLUG" blog:posts:list:1:5 blog:posts:list:1:10 \
  blog:posts:archive blog:tag:posts >/dev/null
echo "已清理"
