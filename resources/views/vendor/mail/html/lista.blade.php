@props(['citas'])
<table class="lista" width="100%" cellpadding="0" cellspacing="0" role="presentation">
@foreach ($citas as $cita)
<tr>
<td class="lista-hora">{{ $cita['hora'] }}</td>
<td class="lista-cita">
<div class="lista-paciente">{{ $cita['paciente'] }}</div>
<div class="lista-servicio">{{ $cita['servicio'] }}</div>
<a href="tel:{{ $cita['telefono'] }}" class="lista-telefono">{{ $cita['numero'] }}</a>
</td>
<td class="lista-accion" align="right">@if ($cita['whatsapp'])<a href="{{ $cita['whatsapp'] }}" class="lista-whatsapp" target="_blank" rel="noopener">WhatsApp</a>@endif</td>
</tr>
@endforeach
</table>
