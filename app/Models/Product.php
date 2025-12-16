<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Product extends Model
{
    protected $fillable = [
        'name',
        'description',
        'price',
        'quantity',
        'image_url',
    ];

    public function favorites()
    {
        return $this->hasMany(\App\Models\Favorite::class);
    }

    public function comments()
    {
        return $this->hasMany(\App\Models\Comment::class);
    }

}
