<x-mail::message>
# {{ ucfirst($dia) }}

@if ($porResolver > 0)
<x-mail::por-resolver :total="$porResolver" />

@endif
<x-mail::lista :citas="$citas" />

<x-mail::button :url="$actionUrl">
{{ $actionText }}
</x-mail::button>
</x-mail::message>
