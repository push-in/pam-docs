#!/usr/bin/env bash
# Build the site for https://pamphp.com and publish it to the static container on the edge server.
# The server serves /opt/pamphp-site/public through the `pamphp-site` container; no restart is needed.
set -Eeuo pipefail
cd "$(dirname "$0")/.."
host="${PAMPHP_HOST:-loki-games}"
# npm ci installs the locked packages; npx would download astro when node_modules is missing.
npm ci --no-audit --no-fund
SITE_URL=https://pamphp.com BASE_PATH=/ nice -n 10 npm run build
# npm run build moves the static site into dist/client/ (scripts/prepare-hosting.mjs).
rsync -az --delete dist/client/ "$host:/opt/pamphp-site/public/"
for url in https://pamphp.com/ https://pamphp.com/install; do
  printf '%-32s %s\n' "$url" "$(curl -s -o /dev/null -w '%{http_code}' -m 15 "$url")"
done
