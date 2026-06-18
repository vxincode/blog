#!/usr/bin/env bash
# 测量某页面所有资源的大小（压缩后传输字节），按大小倒序
set -euo pipefail
URL="${1:-https://www.moecx.com/articles/helloworld}"
BASE=$(printf '%s' "$URL" | sed -E 's#(https?://[^/]+).*#\1#')

HTML=$(curl -sS "$URL")
# 提取所有静态资源 URL（src/href，含 preload 的 woff2）
printf '%s' "$HTML" | grep -oE '(src|href)="[^"]+\.(js|css|woff2?|png|jpe?g|webp|avif|svg|ico)"' \
  | sed -E 's/^(src|href)="//; s/"$//' \
  | sed -E 's#^[^/]*$##' \
  | sort -u > /tmp/assets.txt

echo "页面: $URL"
echo "资源数: $(wc -l < /tmp/assets.txt)"
echo "------------------------------------------------"
total=0
while IFS= read -r path; do
  [ -z "$path" ] && continue
  case "$path" in
    http*) u="$path" ;;
    //*)   u="https:$path" ;;
    *)     u="$BASE$path" ;;
  esac
  sz=$(curl -sS --compressed -o /dev/null -w '%{size_download}' "$u" 2>/dev/null || echo 0)
  total=$((total + sz))
  printf '%9d B  %s\n' "$sz" "$path"
done < /tmp/assets.txt | sort -rn
echo "------------------------------------------------"
printf '合计传输: %d B (%.1f KB)\n' "$total" "$(echo "$total/1024" | bc -l)"
