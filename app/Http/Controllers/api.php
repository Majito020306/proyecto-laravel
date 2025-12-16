<?php
// routes/api.php

use Illuminate\Support\Facades\Route;
use Illuminate\Http\Request;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\FavoriteController;

/*
| La ruta de API está configurada para tener el prefijo /api y NO USAR el middleware CSRF.
*/

// Rutas Públicas de API (Login)
// La ruta es: /api/auth/login
Route::post('auth/login', [AuthController::class, 'login']); 

// Rutas Protegidas (Requiere Token Sanctum)
Route::middleware('auth:sanctum')->group(function () {
    
    // Para el botón de Cerrar Sesión
    Route::post('auth/logout', [AuthController::class, 'logout']);
    
    // Otras rutas de la API protegidas
    Route::apiResource('favorites', FavoriteController::class);
    
    // Ruta de prueba
    Route::get('/user', function (Request $request) {
        return $request->user();
    });
});