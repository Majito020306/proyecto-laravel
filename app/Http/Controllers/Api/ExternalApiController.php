<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;

class ExternalApiController extends Controller
{
    public function fetchData()
    {
        try {
            // Ejemplo: Usando una API pública de prueba (o una API de clima real)
            // URL de ejemplo para un JSON simple (reemplaza con tu API real)
            $response = Http::get('https://api.weather.gov/stations/KNYC/observations/current');

            if ($response->successful()) {
                $data = $response->json();
                
                // Mapear los datos de la API externa a la estructura requerida
                $weather = [
                    'city' => 'Quito', // Hardcodeado para el ejemplo de la tarea
                    'temperature' => round($data['temperature']['value'] ?? 20), // Ejemplo: obtiene un valor y lo redondea
                    'description' => $data['textDescription'] ?? 'Parcialmente nublado'
                ];

                $formattedMessage = "Clima actual de {$weather['city']}: {$weather['temperature']}°C - {$weather['description']}";
                
                return response()->json(['message' => $formattedMessage, 'data' => $weather]);
            }

            return response()->json(['message' => 'No se pudo obtener la información de la API externa.'], 503);

        } catch (\Exception $e) {
            // Manejar errores de conexión o timeout
            return response()->json(['message' => 'Error al conectar con la API externa.'], 500);
        }
    }
}