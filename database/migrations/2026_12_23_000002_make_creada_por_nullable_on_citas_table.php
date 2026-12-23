<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        DB::statement('alter table citas alter column creada_por drop not null');
    }

    public function down(): void
    {
        DB::statement('update citas set creada_por = odontologos.user_id from odontologos where odontologos.id = citas.odontologo_id and creada_por is null');
        DB::statement('alter table citas alter column creada_por set not null');
    }
};
