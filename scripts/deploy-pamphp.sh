#!/usr/bin/env bash
# Build the site for https://pamphp.com and publish it to the static container on the edge server.
# The server serves /opt/pamphp-site/public through the `pamphp-site` container; no restart is needed.
set -Eeuo pipefail
cd "$(dirname "$0")/.."
host="${PAMPHP_HOST:-loki-games}"
SITE_URL=https://pamphp.com BASE_PATH=/ nice -n 10 npx astro build
rsync -az --delete dist/ "$host:/opt/pamphp-site/public/"
for url in https://pamphp.com/ https://pamphp.com/install; do
  printf '%-32s %s\n' "$url" "$(curl -s -o /dev/null -w '%{http_code}' -m 15 "$url")"
done
