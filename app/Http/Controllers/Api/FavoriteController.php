<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Product;
use App\Models\Favorite;

class FavoriteController extends Controller
{
    public function index()
    {
        return \App\Models\Favorite::with('product')
        ->where('user_id', auth()->id())
        ->get();
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'product_id' => ['required', 'exists:products,id'],
        ]);

        $fav = Favorite::firstOrCreate([
            'user_id' => auth()->id(),
            'product_id' => $data['product_id'],
        ]);

        return response()->json($fav, 201);
    }

    public function destroyByProduct($productId)
    {
        $fav = Favorite::where('user_id', auth()->id())
            ->where('product_id', $productId)
            ->first();

        if (!$fav) {
            return response()->json(['message' => 'No está en favoritos'], 404);
        }

        $fav->delete();
        return response()->json(['message' => 'Quitado de favoritos']);
    }
}