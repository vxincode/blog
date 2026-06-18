#!/usr/bin/env bash
# Let's Encrypt 续期：webroot 方式续签 + 重载 nginx。
# 放进 root 的 crontab，每月跑两次即可（certbot 只在距过期 <30 天时才真正续）。
#   crontab -e
#   0 3 1,15 * * /opt/blog/scripts/renew-cert.sh >> /var/log/blog-cert-renew.log 2>&1
set -euo pipefail

COMPOSE_DIR="/opt/blog"
cd "$COMPOSE_DIR"

echo "[$(date '+%F %T')] certbot renew start"
# 通过 certbot 容器续期（使用签发时记录的 webroot 配置）
docker compose --profile cert run --rm certbot renew --quiet

# 续期成功后重载 nginx，使其加载新证书
echo "[$(date '+%F %T')] reload nginx"
docker compose exec -T nginx nginx -s reload

echo "[$(date '+%F %T')] done"
