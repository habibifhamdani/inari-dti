<?php

namespace Tests\Feature;

use App\Enums\BlacklistLevel;
use App\Enums\EditionStatus;
use App\Enums\UserRole;
use App\Models\BlacklistedUser;
use App\Models\DtiEdition;
use App\Models\EditionReferenceImage;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class EditionReferencesAndCommentsTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_upload_add_and_remove_multiple_reference_images(): void
    {
        Storage::fake('s3');

        $superadmin = User::factory()->create(['role' => UserRole::Superadmin]);

        $createResp = $this->actingAs($superadmin, 'sanctum')
            ->post('/api/admin/editions', [
                'title' => 'Multi Ref Edition',
                'prompt' => 'Draw a cosmic knight.',
                'status' => EditionStatus::SubmissionOpen->value,
                'submission_deadline' => now()->addDays(5)->toIso8601String(),
                'voting_deadline' => now()->addDays(10)->toIso8601String(),
                'reference_images' => [
                    UploadedFile::fake()->image('ref1.png', 800, 600),
                    UploadedFile::fake()->image('ref2.jpg', 900, 700),
                ],
            ]);

        $createResp->assertCreated()
            ->assertJsonCount(2, 'edition.reference_images');

        $editionId = (int) $createResp->json('edition.id');
        $firstRefId = (int) $createResp->json('edition.reference_images.0.id');
        $firstRefPath = EditionReferenceImage::query()->findOrFail($firstRefId)->image_path;

        Storage::disk('s3')->assertExists($firstRefPath);

        // Update: remove first image, append a third image
        $updateResp = $this->actingAs($superadmin, 'sanctum')
            ->post("/api/admin/editions/{$editionId}", [
                'remove_reference_image_ids' => [$firstRefId],
                'reference_images' => [
                    UploadedFile::fake()->image('ref3.webp', 700, 700),
                ],
            ]);

        $updateResp->assertOk()
            ->assertJsonCount(2, 'edition.reference_images');

        Storage::disk('s3')->assertMissing($firstRefPath);
        $remainingPaths = EditionReferenceImage::query()
            ->where('edition_id', $editionId)
            ->pluck('image_path')
            ->all();
        $this->assertCount(2, $remainingPaths);

        // Delete edition cleans up all reference images
        $this->actingAs($superadmin, 'sanctum')
            ->deleteJson("/api/admin/editions/{$editionId}")
            ->assertOk();

        foreach ($remainingPaths as $path) {
            Storage::disk('s3')->assertMissing($path);
        }
    }

    public function test_comments_work_on_active_and_archived_editions_and_respect_blacklist(): void
    {
        Storage::fake('s3');

        $admin = User::factory()->create(['role' => UserRole::Admin]);
        $member = User::factory()->create(['name' => 'Member Artist']);
        $other = User::factory()->create(['name' => 'Other Artist']);
        $commentBanned = User::factory()->create(['name' => 'Muted Artist']);
        $interactionBanned = User::factory()->create(['name' => 'Blocked Artist']);

        BlacklistedUser::query()->create([
            'user_id' => $commentBanned->id,
            'level' => BlacklistLevel::CommentBlocked,
            'reason' => 'Spam komentar',
            'blacklisted_by' => $admin->id,
        ]);

        BlacklistedUser::query()->create([
            'user_id' => $interactionBanned->id,
            'level' => BlacklistLevel::InteractionBlocked,
            'reason' => 'Pelanggaran aturan',
            'blacklisted_by' => $admin->id,
        ]);

        $activeEdition = DtiEdition::query()->create([
            'title' => 'Active Edition',
            'slug' => 'active-ed',
            'prompt' => 'Draw a lantern.',
            'status' => EditionStatus::SubmissionOpen,
            'submission_deadline' => now()->addDays(3),
            'voting_deadline' => now()->addDays(6),
        ]);

        $archivedEdition = DtiEdition::query()->create([
            'title' => 'Archived Edition',
            'slug' => 'archived-ed',
            'prompt' => 'Draw a star.',
            'status' => EditionStatus::Completed,
            'submission_deadline' => now()->subDays(10),
            'voting_deadline' => now()->subDays(3),
        ]);

        // Verified member can comment on active & archived editions
        $postActive = $this->actingAs($member, 'sanctum')
            ->postJson("/api/editions/{$activeEdition->id}/comments", [
                'body' => 'Semangat gambarnya guys!',
            ]);
        $postActive->assertCreated()
            ->assertJsonPath('comment.body', 'Semangat gambarnya guys!')
            ->assertJsonPath('comment.can_delete', true);

        $commentId = (int) $postActive->json('comment.id');

        $this->actingAs($member, 'sanctum')
            ->postJson("/api/editions/{$archivedEdition->id}/comments", [
                'body' => 'Keren-keren semua hasilnya!',
            ])
            ->assertCreated();

        // Guest can read comments (clear previous actingAs guard)
        $this->app['auth']->forgetGuards();
        $this->getJson("/api/editions/{$activeEdition->id}/comments")
            ->assertOk()
            ->assertJsonCount(1, 'comments')
            ->assertJsonPath('comments.0.can_delete', false);

        // comment_blocked cannot comment, but CAN still upload submission!
        $this->actingAs($commentBanned, 'sanctum')
            ->postJson("/api/editions/{$activeEdition->id}/comments", [
                'body' => 'Harusnya ditolak',
            ])
            ->assertForbidden()
            ->assertJsonPath('blacklist_level', 'comment_blocked');

        $this->actingAs($commentBanned, 'sanctum')
            ->post("/api/editions/{$activeEdition->id}/submissions", [
                'image' => UploadedFile::fake()->image('still-ok.png', 600, 600),
            ])
            ->assertCreated();

        // interaction_blocked also cannot comment
        $this->actingAs($interactionBanned, 'sanctum')
            ->postJson("/api/editions/{$activeEdition->id}/comments", [
                'body' => 'Ditolak juga',
            ])
            ->assertForbidden()
            ->assertJsonPath('blacklist_level', 'interaction_blocked');

        // Other member cannot delete member's comment, admin can delete it
        $this->actingAs($other, 'sanctum')
            ->deleteJson("/api/editions/{$activeEdition->id}/comments/{$commentId}")
            ->assertForbidden();

        $this->actingAs($admin, 'sanctum')
            ->deleteJson("/api/editions/{$activeEdition->id}/comments/{$commentId}")
            ->assertOk();

        $this->getJson("/api/editions/{$activeEdition->id}/comments")
            ->assertOk()
            ->assertJsonCount(0, 'comments');
    }
}
