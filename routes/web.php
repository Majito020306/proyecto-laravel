<?php
// routes/web.php

use Illuminate\Support\Facades\Route;

// Ruta principal: Sirve index.html (el catálogo)
Route::get('/', function () {
    $indexPath = public_path('index.html');
    if (file_exists($indexPath)) {
        return response(file_get_contents($indexPath), 200)
                ->header('Content-Type', 'text/html');
    }
    return 'Error: El archivo index.html no se encuentra en la carpeta public de Laravel.';
});

// Ruta secundaria: Sirve login.html (si la navegación lo necesita)
Route::get('/login.html', function () {
    $loginPath = public_path('login.html');
    if (file_exists($loginPath)) {
        return response(file_get_contents($loginPath), 200)
                ->header('Content-Type', 'text/html');
    }
    return 'Error: El archivo login.html no se encuentra.';
});

// NO DEBE HABER NINGUNA OTRA RUTA POST AQUÍ.