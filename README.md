# Vidadent

Sistema de citas para un consultorio dental. El paciente reserva solo y el odontólogo ve su agenda ordenada.

Estado actual, base del proyecto. Todavía no incluye citas, horarios ni servicios.

## Stack

- PHP 8.5 y Laravel 13
- React 19 con TypeScript, Inertia 3 y Tailwind 4
- PostgreSQL 17 y Redis 8
- Vite, Pest, Pint y Larastan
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

Corregir el estilo automáticamente.

```sh
docker compose exec node composer lint
docker compose exec node npm run check:fix
```

## Autor

Ing. Alcides Aucatoma Avila
