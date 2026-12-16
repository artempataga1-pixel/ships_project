#!/usr/bin/env bash
# Сборка сайта для хостинга Reg.ru (без Node.js): готовые HTML-файлы + PHP-приём
# заявок. Результат — папка и архив, которые заливаются в корень сайта.
#
#   scripts/build-regru.sh [папка-результата]
#
# Проект копируется во временную папку: серверный роут src/app/api (он для
# Vercel) в статическую сборку не попадает, рабочая копия не трогается.
# lead-config.php с паролями в сборку не кладётся — он живёт только на хостинге.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="${1:-$ROOT/regru-build}"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

rsync -a --exclude node_modules --exclude .next --exclude .git --exclude out \
  --exclude tmp --exclude "reference 2" --exclude dizain --exclude contact-section-package \
  --exclude regru-build "$ROOT/" "$WORK/"
rm -rf "$WORK/src/app/api"

cd "$WORK"
if [ -d "$ROOT/node_modules" ] && [ -z "${FRESH_INSTALL:-}" ]; then
  ln -s "$ROOT/node_modules" node_modules
else
  npm ci --no-audit --no-fund
fi

STATIC_EXPORT=1 NEXT_PUBLIC_SITE_URL="${NEXT_PUBLIC_SITE_URL:-https://shumskaya.pro}" npx next build

cp -R deploy/regru/. out/
# Права для веб-сервера хостинга: файлы 644, папки 755 (файлы, скопированные
# с правами только для владельца, отдавались бы с ошибкой 403)
find out -type d -exec chmod 755 {} + && find out -type f -exec chmod 644 {} +
rm -rf "$OUT" "$OUT.zip"
mkdir -p "$(dirname "$OUT")"
cp -R out "$OUT"
(cd "$OUT" && zip -qr "$OUT.zip" . -x "api/lead-config.php")
echo "Готово: $OUT и $OUT.zip"
