#!/usr/bin/env bash
# La demo por la red, con la base de recorridos
set -euo pipefail

cd "$(dirname "$0")/../.."

export DEMO_EXTRA=tests/recorridos/demo.yaml
trap './demo.sh apagar' EXIT

./demo.sh prender "${1:-}"

direccion=$(DEMO_IP=127.0.0.1 docker compose port web 80)
export DEMO_IP=${direccion%:*}
compose=(docker compose -f compose.yaml -f compose.demo.yaml -f "$DEMO_EXTRA")

"${compose[@]}" exec -T app php artisan migrate:fresh --force --quiet
"${compose[@]}" exec -T app php artisan tinker --execute="require base_path('tests/recorridos/preparar.php');"
"${compose[@]}" run --rm -T recorridos
