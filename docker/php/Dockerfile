FROM composer:2.11.4 AS composer

FROM node:26.15.1-trixie-slim AS node-oficial

FROM php:8.5.14-fpm-trixie AS app

ARG USUARIO_ID=1000
ARG GRUPO_ID=1000

RUN apt-get update \
    && apt-get install -y --no-install-recommends git libatomic1 libpq-dev unzip \
    && docker-php-ext-install -j"$(nproc)" pcntl pdo_pgsql \
    && pecl install redis-6.3.0 \
    && docker-php-ext-enable redis \
    && rm -rf /var/lib/apt/lists/* /tmp/pear

COPY --from=composer /usr/bin/composer /usr/local/bin/composer
COPY docker/php/php.ini /usr/local/etc/php/conf.d/zz-vidadent.ini

RUN groupadd --gid "$GRUPO_ID" vidadent \
    && useradd --uid "$USUARIO_ID" --gid "$GRUPO_ID" --create-home vidadent

WORKDIR /var/www/html
USER vidadent

FROM app AS node

USER root
COPY --from=node-oficial /usr/local/bin/node /usr/local/bin/node
COPY --from=node-oficial /usr/local/lib/node_modules /usr/local/lib/node_modules
RUN ln -s ../lib/node_modules/npm/bin/npm-cli.js /usr/local/bin/npm \
    && ln -s ../lib/node_modules/npm/bin/npx-cli.js /usr/local/bin/npx
USER vidadent

CMD ["npm", "run", "dev"]

FROM node AS recorridos

USER root
ENV PLAYWRIGHT_BROWSERS_PATH=/opt/navegadores
RUN npx --yes playwright@1.66.1 install --with-deps chromium-headless-shell \
    && rm -rf /var/lib/apt/lists/* /root/.npm
USER vidadent

CMD ["npm", "run", "recorridos"]
