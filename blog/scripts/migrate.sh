#!/bin/bash
# 容器启动前执行数据库迁移（作为 Release Command 或 entrypoint 前置）
# 在 Zeabur/Docker 部署时：docker compose exec app bun run scripts/migrate.sh
set -e

echo "→ Running database migrations..."
bun run db:migrate
echo "✓ Migrations applied."
