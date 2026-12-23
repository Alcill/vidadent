<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
<head>
<title>{{ config('app.name') }}</title>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<style>
:root {
color-scheme: light dark;
}

@media (max-width: 600px) {
.content-cell {
padding: 32px 24px !important;
}

.header {
padding: 24px !important;
}

.footer-cell {
padding: 20px 24px 32px !important;
}

.button {
display: block !important;
}

.action table {
width: 100% !important;
}
}

@media (prefers-color-scheme: dark) {
body,
.wrapper {
background-color: #081a20 !important;
}

.inner-body {
background-color: #0e2a33 !important;
}

.header {
background-color: #1d404c !important;
}

.inner-body h1,
.inner-body p,
.inner-body strong,
.inner-body span,
.inner-body .servicio,
.inner-body .dia,
.inner-body .numero,
.inner-body .hora,
.inner-body .codigo {
color: #ffffff !important;
}

.subcopy,
.subcopy p,
.footer p {
color: #b4c8cf !important;
}

.subcopy a {
color: #b4c8cf !important;
}

.subcopy {
border-color: #46606a !important;
}
}
</style>
{!! $head ?? '' !!}
</head>
<body>
<table class="wrapper" width="100%" cellpadding="0" cellspacing="0" role="presentation">
<tr>
<td align="center">
<table class="content" width="100%" cellpadding="0" cellspacing="0" role="presentation">
{!! $header ?? '' !!}
<tr>
<td class="inner-body content-cell">
{!! Illuminate\Mail\Markdown::parse($slot) !!}

{!! $subcopy ?? '' !!}
</td>
</tr>
{!! $footer ?? '' !!}
</table>
</td>
</tr>
</table>
</body>
</html>
