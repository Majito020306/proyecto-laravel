<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use App\Models\User; // <-- ¡IMPORTANTE! Faltaba el modelo User
use Illuminate\Support\Facades\Hash; // <-- ¡IMPORTANTE! Faltaba el Hash

class UserSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // 1. Usuario Administrador (Para CRUD de Productos)
        User::create([
            'name' => 'Admin User',
            'email' => 'admin@mail.com',
            'password' => Hash::make('password'),
            'is_admin' => true, // <-- El campo clave para el acceso al CRUD de Admin
            'email_verified_at' => now(),
        ]);

        // 2. Usuario Regular (Para Favoritos y Comentarios)
        User::create([
            'name' => 'Regular User',
            'email' => 'user@mail.com',
            'password' => Hash::make('password'),
            'is_admin' => false,
            'email_verified_at' => now(),
        ]); // <-- Se agregó el paréntesis de cierre y el punto y coma (;)
    }
}