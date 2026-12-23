<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
        <meta name="color-scheme" content="light">
        <meta name="theme-color" content="#0E2A33">

        <link rel="icon" href="/favicon.svg" type="image/svg+xml">

        @if ($page['component'] === 'portada')
            <link rel="preload" as="font" type="font/woff2" href="{{ Vite::asset('resources/fonts/hanken-grotesk-vidadent.woff2') }}" crossorigin="anonymous">
            <link rel="preload" as="image" type="image/webp" href="{{ Vite::asset('resources/images/muela.webp') }}" media="(min-width: 48rem)" fetchpriority="high" crossorigin="anonymous">
            <link rel="preload" as="image" type="image/webp" href="{{ Vite::asset('resources/images/muela-movil.webp') }}" media="(max-width: 47.99rem)" fetchpriority="high" crossorigin="anonymous">
        @endif

        @fonts

        @viteReactRefresh
        @vite(['resources/css/app.css', 'resources/js/app.tsx', "resources/js/pages/{$page['component']}.tsx"])
        <x-inertia::head>
            <title>{{ config('app.name') }}</title>
        </x-inertia::head>
    </head>
    <body class="font-sans">
        @if ($page['component'] === 'portada')
            <div id="arranque" class="escenario arranque" aria-hidden="true">
                <div class="escena">
                    <div class="palabra escena-palabra">Vidadent</div>
                    <div class="escena-objeto">
                        <picture>
                            <source media="(max-width: 47.99rem)" srcset="{{ Vite::asset('resources/images/muela-movil.webp') }}">
                            <img src="{{ Vite::asset('resources/images/muela.webp') }}" alt="" crossorigin="anonymous" class="entra-muela" style="width: 100%; height: 100%">
                        </picture>
                    </div>
                </div>
            </div>
        @endif
        <x-inertia::app />
    </body>
</html>
