<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class EditionComment extends Model
{
    use HasFactory;

    protected $fillable = [
        'edition_id',
        'user_id',
        'body',
    ];

    public function edition(): BelongsTo
    {
        return $this->belongsTo(DtiEdition::class, 'edition_id');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }
}
