# Vidadent

Sistema de citas para un consultorio dental. El paciente reserva solo y el odontólogo ve su agenda ordenada.

Estado actual, cuentas, reserva con y sin cuenta, la agenda del odontólogo con sus horarios, bloqueos y servicios, y sus avisos por correo.

## Stack

- PHP 8.5 y Laravel 13
- React 19 con TypeScript, Inertia 3 y Tailwind 4
- PostgreSQL 17 y Redis 8
- Vite, Pest, Playwright, Pint y Larastan
- Docker Compose, Caddy y GitHub Actions

## Requisitos

- Docker con Docker Compose
- Git

## Levantarlo por primera vez

Los comandos se ejecutan dentro de la carpeta del proyecto.

1. Crear el archivo de configuración.

    ```sh
    cp .env.example .env
    ```

2. Generar una clave para la base de datos y pegarla en `.env`, en `DB_PASSWORD`.

    ```sh
    openssl rand -hex 24
    ```

3. Construir las imágenes.

    ```sh
    docker compose build
    ```

4. Instalar los paquetes y generar la clave de la aplicación.

    ```sh
    docker compose run --rm --no-deps app composer install
    docker compose run --rm --no-deps app php artisan key:generate
    docker compose run --rm --no-deps node npm ci
    ```

5. Prender los contenedores y crear las tablas.

    ```sh
    docker compose up -d
    docker compose exec app php artisan migrate
    ```

6. Abrir <http://localhost:8000>.

Si `id -u` o `id -g` no muestran 1000, cambia `USUARIO_ID` y `GRUPO_ID` en `.env` antes de construir. Si cambias `PUERTO_WEB`, cambia también `APP_URL`.

## Cuentas

Los pacientes se registran desde la página. Las cuentas del odontólogo y del administrador se crean con este comando, que pregunta el rol, el nombre, el correo y la contraseña.

```sh
docker compose exec app php artisan vidadent:crear-personal
```

La contraseña no se ve al escribirla y necesita al menos 12 caracteres. El administrador tiene que activar la verificación en dos pasos la primera vez que ingresa.

## Servicios y horarios

Los servicios iniciales y el horario del odontólogo se cargan con este comando. Se puede repetir, no duplica ni pisa cambios.

```sh
docker compose exec app php artisan db:seed
```

Si hay servicios, no agrega ninguno. Si un odontólogo no tiene horario, le carga el inicial. Después se cambian desde el panel, en Horarios y Servicios. Los topes de reserva están en `config/vidadent.php`.

## Reservas

Los pacientes reservan en `/reservar` con su nombre y su celular, no necesitan cuenta. Al terminar reciben el enlace de su cita, donde la ven y la cancelan. Quien tiene cuenta ve sus citas en `/mis-citas`.

Cada celular puede tener 2 citas por venir.

El teléfono, el WhatsApp y la dirección del consultorio se cargan en `.env`, en `CONSULTORIO_TELEFONO`, `CONSULTORIO_WHATSAPP` y `CONSULTORIO_DIRECCION`. El WhatsApp lleva el código de país. Lo que quede vacío no se muestra.

## Logo

Es opcional. Sin logo se ve la palabra Vidadent. El archivo se guarda en `storage/app/marca/`, fuera de Git.

Sirve un SVG o un PNG con fondo transparente, de hasta 2 MB. Cambia `/ruta/del/logo` por la carpeta donde está.

```sh
docker compose run --rm --no-deps -v /ruta/del/logo:/logo:ro app php artisan vidadent:logo /logo/logo.svg
```

Para que en la portada llegue por partes, agrega hasta 4 capas, de atrás hacia adelante y con el mismo tamaño de lienzo. La primera llega desde arriba, la segunda desde abajo a la izquierda, la tercera desde la derecha y la última sube al final.

```sh
docker compose run --rm --no-deps -v /ruta/del/logo:/logo:ro app php artisan vidadent:logo /logo/logo.svg --capa=/logo/capa-1.svg --capa=/logo/capa-2.svg
```

Para sacarlo.

```sh
docker compose exec app php artisan vidadent:logo --quitar
```

## Agenda

El odontólogo ve su día en `/agenda` y su semana en `/agenda/semana`. Ahí agenda, mueve, cancela y marca la asistencia. La agenda se actualiza sola cada 30 segundos.

Al mover o cancelar, el paciente recibe un correo si tiene uno comprobado. Si no, la pantalla ofrece el mensaje para WhatsApp.

Para llenar la agenda con pacientes y citas inventados, solo en local.

```sh
docker compose exec app php artisan vidadent:datos-demo
```

Llena los 7 días anteriores, hoy y los 60 siguientes. Se puede repetir, completa solo los días que faltan.

## Eventos de seguridad

El sistema anota ingresos, intentos fallidos y cambios de seguridad. Este comando borra los de más de 180 días.

```sh
docker compose exec app php artisan vidadent:borrar-eventos
```

## Avisos al odontólogo

El odontólogo recibe por correo la lista del día a las 7:00, hora de Bolivia, y un aviso cuando un paciente reserva o cancela. Si el sistema estaba apagado a las 7:00, la lista sale al prenderse, hasta las 12:00. Sin citas no sale.

En `/mi-cuenta` elige a qué correo llegan y apaga los avisos de cada reserva. El administrador reenvía la lista de hoy desde `/sistema`.

Los servicios `cola` y `tareas` se prenden con los demás. Si cambias el código o el `.env`, reinícialos, porque siguen con lo anterior.

```sh
docker compose restart cola tareas
```

Los avisos de más de 180 días se borran solos cada día, igual que los eventos de seguridad.

## Correo

### Mailpit, para probar

Así viene configurado. Ningún correo sale a internet, todos se ven en <http://localhost:8025>.

### Gmail, para enviar de verdad

1. En la cuenta de Google, activa la verificación en dos pasos y crea una contraseña de aplicación en <https://myaccount.google.com/apppasswords>.
2. Cambia estas variables en `.env`. La contraseña de aplicación va sin espacios.

    ```ini
    MAIL_HOST=smtp.gmail.com
    MAIL_PORT=465
    MAIL_USERNAME=tu-cuenta@gmail.com
    MAIL_PASSWORD=la-contraseña-de-aplicación
    MAIL_FROM_ADDRESS="tu-cuenta@gmail.com"
    ```

3. Reinicia los servicios que envían.

    ```sh
    docker compose restart cola tareas
    ```

4. Comprueba que sale. Si falla, dice qué está mal.

    ```sh
    docker compose exec app php artisan vidadent:probar-correo tu-cuenta@gmail.com
    ```

Con Gmail puesto, los correos a `example.com` y otros dominios de ejemplo no salen.

### Volver a Mailpit

Deja `MAIL_HOST=correo` y `MAIL_PORT=1025`, vacía `MAIL_USERNAME` y `MAIL_PASSWORD`, y repite el paso 3.

## Demo desde el celular

El celular y la PC tienen que estar en la misma red. Sirve la zona wifi del propio celular.

```sh
./demo.sh prender
```

Prepara las pantallas, publica la web en la dirección de la PC y la muestra. Mailpit, la base y Redis siguen solo en la PC. Mientras dura, usa esa misma dirección también en la PC, `localhost:8000` no responde.

```sh
./demo.sh apagar
```

Apaga la demo y deja todo como estaba. Los datos se conservan.

- Si la PC tiene varias direcciones, elige la de la red local. Para usar otra, `./demo.sh prender 192.168.1.20`.
- Si cambias de red, repite `./demo.sh prender`, porque la dirección cambia.
- Va por http, sin cifrar. Úsala en una red de confianza y con pacientes inventados.
- El ingreso con Google no aparece, porque Google no acepta esas direcciones.

Si el celular no abre la página, mira primero que esté en la misma red. Después mira el cortafuegos, `sudo ufw status` dice si está activo. Si lo está y la bloquea, `sudo ufw allow from 192.168.1.0/24 to any port 8000 proto tcp` la permite solo desde esa red. Cambia la red por la tuya.

## Ingreso con Google

Es opcional y solo para pacientes. Sin claves, el botón no aparece.

1. En Google Cloud, crea un cliente de OAuth de tipo aplicación web.
2. Como dirección de retorno autorizada, pon `http://localhost:8000/ingresar/google/retorno`.
3. Llena en `.env` las variables `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` y `GOOGLE_REDIRECT_URI`. La última lleva la misma dirección del paso 2.

## Uso diario

| Comando                  | Qué hace                                          |
| ------------------------ | ------------------------------------------------- |
| `docker compose up -d`   | Prende todo                                       |
| `docker compose ps`      | Muestra qué está prendido                         |
| `docker compose logs -f` | Muestra los registros en vivo, se sale con Ctrl+C |
| `docker compose down`    | Apaga todo y conserva los datos                   |

`docker compose down -v` borra también la base de datos. No lo uses para apagar.

## Pruebas y calidad

Con los contenedores prendidos.

```sh
docker compose exec node composer calidad
```

Revisa el estilo, el análisis de PHP y TypeScript, los tipos y las pruebas. Las pruebas usan la base `vidadent_pruebas`, separada de la de desarrollo.

Solo las pruebas.

```sh
docker compose exec node composer test
```

Recorridos en un navegador, contra la base `vidadent_recorridos`. La primera vez se construye una imagen con Chromium.

```sh
docker compose run --rm recorridos
```

La demo por la dirección de red, también con la base de recorridos. Prende la demo, la prueba y la apaga.

```sh
tests/recorridos/demo.sh
```

Corregir el estilo automáticamente.

```sh
docker compose exec node composer lint
docker compose exec node npm run check:fix
```

## Autor

Ing. Alcides Aucatoma Avila
