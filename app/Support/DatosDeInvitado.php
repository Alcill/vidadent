<?php

namespace App\Support;

final readonly class DatosDeInvitado
{
    public function __construct(
        public string $nombre,
        public string $telefono,
        public string $correo,
    ) {}
}
