<x-mail::message>
# {{ $greeting ?? $subject ?? config('app.name') }}

@foreach ($introLines as $line)
{{ $line }}

@endforeach
@isset($actionText)
<x-mail::button :url="$actionUrl">
{{ $actionText }}
</x-mail::button>
@endisset

@foreach ($outroLines as $line)
{{ $line }}

@endforeach
Saludos,<br>
{{ config('app.name') }}

@isset($actionText)
<x-slot:subcopy>
@include('correos.copia-enlace', ['texto' => $actionText, 'enlace' => $actionUrl])
</x-slot:subcopy>
@endisset
</x-mail::message>
