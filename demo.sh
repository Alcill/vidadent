#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

marca=storage/framework/demo-prendida
servicios=(app web db redis correo cola tareas)

demo() {
    docker compose -f compose.yaml -f compose.demo.yaml ${DEMO_EXTRA:+-f "$DEMO_EXTRA"} "$@"
}

avisar() {
    printf '\n%s\n' "$*"
}

# Dirección y nombre de cada red
redes() {
    ip -4 -o addr show up scope global |
        awk '{ split($4, d, "/"); print d[1], $2 }' |
        grep -Ev ' (docker|br-|veth|virbr|vboxnet|vmnet|tun|tap|wg|tailscale|zt|podman|cni)' || true
}

elegir_ip() {
    local lista principal
    lista=$(redes)

    if [ -z "$lista" ]; then
        avisar 'No hay red. Conecta la PC al wifi, o a la zona wifi del celular, y repite.' >&2
        exit 1
    fi

    if [ -n "${1:-}" ]; then
        if ! grep -q "^$1 " <<<"$lista"; then
            avisar "La PC no tiene la dirección $1. Tiene estas." >&2
            echo "$lista" >&2
            exit 1
        fi
        echo "$1"
        return
    fi

    principal=$(ip -4 route show default | awk '{ for (i = 1; i < NF; i++) if ($i == "dev") { print $(i + 1); exit } }')
    lista=$(awk -v red="$principal" '$2 == red { print; hay = 1 } { resto = resto $0 "\n" } END { if (!hay) printf "%s", resto }' <<<"$lista")
    # Primero las direcciones de red local
    { grep -E '^(10\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[01])\.)' <<<"$lista" || echo "$lista"; } | head -n 1 | cut -d ' ' -f 1
}

prender() {
    local ip direccion
    ip=$(elegir_ip "${1:-}")

    if [ "$(redes | wc -l)" -gt 1 ]; then
        avisar 'La PC tiene varias direcciones.'
        redes
        echo "Uso $ip, la de la red local. Para usar otra, ./demo.sh prender DIRECCIÓN"
    fi

    if [ ! -f "$marca" ]; then
        if [ -n "$(docker compose ps -q node 2>/dev/null)" ]; then
            echo prendido >"$marca"
        else
            echo apagado >"$marca"
        fi
    fi

    export DEMO_IP=$ip

    avisar 'Preparo las pantallas, tarda unos segundos.'
    docker compose stop node >/dev/null 2>&1 || true
    docker compose run --rm --no-deps -T node npm run build >storage/logs/demo.log 2>&1 || {
        tail -n 20 storage/logs/demo.log
        avisar 'No se pudieron preparar las pantallas.'
        exit 1
    }
    # Sin este archivo no usa Vite
    rm -f public/hot

    demo up -d "${servicios[@]}"
    direccion="http://$(demo port web 80)"

    for _ in $(seq 30); do
        if curl -fsS -o /dev/null --max-time 3 "$direccion/up" 2>/dev/null; then
            avisar 'Listo. Con el celular en la misma red, abre esta dirección.'
            avisar "    $direccion"
            avisar 'Úsala también en la PC. Los correos de prueba siguen en Mailpit, solo en la PC.'
            avisar 'Si en el celular no abre.'
            echo '1. Comprueba que esté en la misma red wifi que la PC, sin datos móviles.'
            echo '2. Algunas redes de invitados no dejan que los equipos se vean. Usa la zona wifi del celular.'
            echo '3. Mira si el cortafuegos está activo con, sudo ufw status'
            return
        fi
        sleep 1
    done

    avisar 'Los contenedores prendieron pero la página no responde. Mira, docker compose logs app web'
    exit 1
}

apagar() {
    local estado=apagado
    [ -f "$marca" ] && estado=$(cat "$marca")

    # Compose pide un valor para apagar
    DEMO_IP=${DEMO_IP:-127.0.0.1} demo down
    rm -rf public/build "$marca" storage/logs/demo.log

    if [ "$estado" = prendido ]; then
        docker compose up -d
        avisar 'La demo se apagó. El sistema volvió a quedar solo en la PC.'
    else
        avisar 'La demo se apagó. Para usarlo solo en la PC, docker compose up -d'
    fi
}

case "${1:-}" in
    prender) prender "${2:-}" ;;
    apagar) apagar ;;
    *)
        echo 'Uso, ./demo.sh prender  o  ./demo.sh apagar'
        exit 1
        ;;
esac
