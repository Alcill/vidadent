@foreach ($citas as $cita)
{{ $cita['hora'] }} {{ $cita['paciente'] }}
{{ $cita['servicio'] }}, {{ $cita['numero'] }}
@if ($cita['whatsapp'])
{{ $cita['whatsapp'] }}
@endif

@endforeach
