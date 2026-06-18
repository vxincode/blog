#!/usr/bin/env bash
# 在服务器上执行：构建并启动 blog（带 Redis 缓存）。
# 关键顺序：postgres+redis 起来 → 迁移 → 用 DB 构建镜像（ISR 预渲染需要 DB）→ 起 app+nginx。
set -euo pipefail
cd /opt/blog

echo "===== 1. 启动 postgres + redis ====="
docker compose up -d postgres redis
echo "--- 等待 postgres 健康 ---"
for i in $(seq 1 30); do
  if docker compose exec -T postgres pg_isready -U blog -d blog >/dev/null 2>&1; then
    echo "postgres ready"; break
  fi
  sleep 2
  [ "$i" = 30 ] && { echo "postgres 未就绪，退出"; exit 1; }
done

echo "===== 2. 确定 compose 网络名 & 数据库连接串 ====="
NETWORK=$(docker inspect blog-postgres --format '{{range $k,$v := .NetworkSettings.Networks}}{{$k}}{{end}}')
echo "build/migrate 网络: $NETWORK"
# shellcheck disable=SC1091
set -a; . /opt/blog/.env; set +a
DB_URL="postgresql://${DB_USER:-blog}:${DB_PASSWORD}@postgres:5432/${DB_NAME:-blog}"
echo "DATABASE_URL=postgresql://***@postgres:5432/${DB_NAME:-blog}"

echo "===== 3. 迁移（用一次性 bun 容器，连 compose 网络的 postgres）====="
docker run --rm \
  --network "$NETWORK" \
  -v /opt/blog:/app -w /app \
  -e DATABASE_URL="$DB_URL" \
  oven/bun:1 sh -lc "bun install --frozen-lockfile >/dev/null && bun run db:migrate"

echo "===== 4. 构建应用镜像（--network 让 next build 能连 postgres）====="
docker build \
  --network "$NETWORK" \
  --build-arg "DATABASE_URL=$DB_URL" \
  -t blog-app:latest /opt/blog

echo "===== 5. 启动 app + nginx（postgres/redis 已在运行）====="
docker compose up -d --no-build

echo "===== 6. 容器状态 ====="
docker compose ps
echo "----- app 最近日志 -----"
docker compose logs --tail=20 app || true
