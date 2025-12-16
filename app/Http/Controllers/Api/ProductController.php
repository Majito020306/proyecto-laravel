<?php

// app/Http/Controllers/Api/ProductController.php
namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Product;
use Illuminate\Http\Request;

class ProductController extends Controller
{
    // 📌 LISTAR (público)
    public function index()
    {
        return Product::latest()->get();
    }

    // 📌 CREAR (admin)
    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => 'required|string|max:150',
            'description' => 'required|string',
            'price' => 'required|numeric|min:0',
            'quantity' => 'required|integer|min:0',
            'image_url' => 'required|url',
        ]);

        return Product::create($data);
    }

    // 📌 MOSTRAR 1
    public function show(Product $product)
    {
        return $product;
    }

    // 📌 EDITAR (admin)
    public function update(Request $request, Product $product)
    {
        $data = $request->validate([
            'name' => 'required|string|max:150',
            'description' => 'required|string',
            'price' => 'required|numeric|min:0',
            'quantity' => 'required|integer|min:0',
            'image_url' => 'required|url',
        ]);

        $product->update($data);

        return $product;
    }

    // 📌 ELIMINAR (admin)
    public function destroy(Product $product)
    {
        $product->delete();
        return response()->json(['message' => 'Producto eliminado']);
    }
}
