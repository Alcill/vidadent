<x-mail::message>
# {{ $titulo }}

@foreach ($antes as $linea)
{{ $linea }}

@endforeach
@isset($paciente)
<div class="persona">{{ $paciente }}</div>
@endisset
<div class="servicio">{{ $servicio }}</div>

<table class="cuando" cellpadding="0" cellspacing="0" role="presentation"><tr>
<td class="numero">{{ $numero }}</td>
<td class="dia">{{ $semana }}
<br>{{ $mes }}
<span class="hora">{{ $hora }}</span></td>
</tr></table>

@foreach ($lineas as $linea)
{{ $linea }}

@endforeach
<x-mail::button :url="$actionUrl">
{{ $actionText }}
</x-mail::button>

@foreach ($despues as $linea)
{{ $linea }}

@endforeach
<x-slot:subcopy>
@include('correos.copia-enlace', ['texto' => $actionText, 'enlace' => $actionUrl])
</x-slot:subcopy>
</x-mail::message>
