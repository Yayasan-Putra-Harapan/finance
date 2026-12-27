<!DOCTYPE html>
<html lang="id">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>@yield('title')</title>
        <style>
            body { margin: 0; min-height: 100vh; display: grid; place-items: center; font-family: ui-sans-serif, system-ui, "Segoe UI", sans-serif; color: #0f172a; background: #f8fafc; }
            main { max-width: 28rem; padding: 1.5rem; }
            p { margin: 0 0 .5rem; color: #475569; }
            h1 { margin: 0 0 1.5rem; font-size: 1.375rem; line-height: 1.4; }
            a { display: inline-block; padding: .75rem 1rem; border-radius: .5rem; background: #1d4ed8; color: #fff; text-decoration: none; font-weight: 600; }
            a:focus-visible { outline: 3px solid #93c5fd; outline-offset: 2px; }
        </style>
    </head>
    <body>
        <main>
            <p>Kode @yield('code')</p>
            <h1>@yield('message')</h1>
            <a href="{{ url('/') }}">Kembali ke beranda</a>
        </main>
    </body>
</html>
