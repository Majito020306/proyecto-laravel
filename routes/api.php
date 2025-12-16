<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\FavoriteController;
use App\Http\Controllers\Api\ProductController;
use App\Http\Controllers\Api\CommentController;

/*
| La ruta de API está configurada para tener el prefijo /api
| y NO usar el middleware CSRF (por defecto).
*/

// Rutas públicas
Route::post('auth/login', [AuthController::class, 'login']);
Route::post('auth/register', [AuthController::class, 'register']);

// Rutas protegidas con Sanctum
Route::middleware('auth:sanctum')->group(function () {

    Route::post('auth/logout', [AuthController::class, 'logout']);

    Route::apiResource('favorites', FavoriteController::class)
    ->only(['index', 'store', 'destroy']);

    Route::get('favorites', [FavoriteController::class, 'index']);
    Route::post('favorites', [FavoriteController::class, 'store']);
    Route::delete('favorites/by-product/{productId}', [FavoriteController::class, 'destroyByProduct']);

    Route::get('products/{product}/comments', [CommentController::class, 'index']);
    Route::post('products/{product}/comments', [CommentController::class, 'store']);


    Route::get('user', function (Request $request) {
        return $request->user();
    });
});

// público
Route::get('products', [ProductController::class, 'index']);
Route::get('products/{product}', [ProductController::class, 'show']);

// admin (protegido por token + admin)
Route::middleware(['auth:sanctum', 'admin'])->group(function () {
    Route::post('products', [ProductController::class, 'store']);
    Route::put('products/{product}', [ProductController::class, 'update']);
    Route::delete('products/{product}', [ProductController::class, 'destroy']);
});



