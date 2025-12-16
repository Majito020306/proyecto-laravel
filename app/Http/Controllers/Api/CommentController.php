<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Product;
use App\Models\Comment;

class CommentController extends Controller
{
    // GET /api/products/{product}/comments
    public function index(Product $product)
    {
        return Comment::with(['user:id,name'])
            ->where('product_id', $product->id)
            ->orderBy('created_at', 'desc')
            ->get()
            ->map(function ($c) {
                return [
                    'id' => $c->id,
                    'body' => $c->body,
                    'created_at' => $c->created_at,
                    'user' => [
                        'id' => $c->user->id,
                        'name' => $c->user->name,
                    ],
                ];
            });
    }

    // POST /api/products/{product}/comments
    public function store(Request $request, Product $product)
    {
        $data = $request->validate([
            'body' => ['required', 'string', 'max:200'],
        ]);

        $comment = Comment::create([
            'user_id' => $request->user()->id,
            'product_id' => $product->id,
            'body' => trim($data['body']),
        ]);

        return response()->json([
            'id' => $comment->id,
            'body' => $comment->body,
            'created_at' => $comment->created_at,
            'user' => [
                'id' => $request->user()->id,
                'name' => $request->user()->name,
            ],
        ], 201);
    }
}
