<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('edition_reference_images', function (Blueprint $table) {
            $table->id();
            $table->foreignId('edition_id')->constrained('dti_editions')->cascadeOnDelete();
            $table->string('image_url');
            $table->string('image_path');
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->timestamps();

            $table->index(['edition_id', 'sort_order']);
        });

        // Non-destructive backfill for existing editions that already have a single reference image.
        $existing = DB::table('dti_editions')
            ->whereNotNull('reference_image_url')
            ->where('reference_image_url', '!=', '')
            ->get(['id', 'reference_image_url', 'reference_image_path', 'created_at', 'updated_at']);

        foreach ($existing as $row) {
            DB::table('edition_reference_images')->insert([
                'edition_id' => $row->id,
                'image_url' => $row->reference_image_url,
                'image_path' => $row->reference_image_path ?? '',
                'sort_order' => 0,
                'created_at' => $row->created_at ?? now(),
                'updated_at' => $row->updated_at ?? now(),
            ]);
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('edition_reference_images');
    }
};
