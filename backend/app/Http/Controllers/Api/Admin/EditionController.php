<?php

namespace App\Http\Controllers\Api\Admin;

use App\Enums\EditionStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StoreEditionRequest;
use App\Http\Requests\Admin\UpdateEditionRequest;
use App\Http\Resources\DtiEditionResource;
use App\Models\DtiEdition;
use App\Models\EditionReferenceImage;
use App\Models\Submission;
use App\Services\ImageStorageService;
use App\Services\LeaderboardService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\Response;

class EditionController extends Controller
{
    public function index(): JsonResponse
    {
        $editions = DtiEdition::query()
            ->with('referenceImages')
            ->withCount(['visibleSubmissions', 'submissions', 'votes', 'comments'])
            ->orderByDesc('created_at')
            ->get();

        return response()->json([
            'editions' => DtiEditionResource::collection($editions),
        ]);
    }

    public function store(StoreEditionRequest $request, ImageStorageService $storage): JsonResponse
    {
        $validated = $request->validated();
        $slug = $validated['slug'] ?? $this->generateUniqueSlug($validated['title']);

        $edition = DtiEdition::query()->create([
            'title' => $validated['title'],
            'slug' => $slug,
            'prompt' => $validated['prompt'],
            'status' => $validated['status'] ?? EditionStatus::Draft->value,
            'submission_deadline' => $validated['submission_deadline'],
            'poll_deadline' => $validated['poll_deadline'] ?? null,
            'voting_deadline' => $validated['voting_deadline'],
        ]);

        $uploadedFiles = [];
        if ($request->hasFile('reference_images')) {
            $files = $request->file('reference_images');
            $uploadedFiles = is_array($files) ? $files : [$files];
        } elseif ($request->hasFile('reference_image')) {
            $uploadedFiles = [$request->file('reference_image')];
        }

        foreach (array_values($uploadedFiles) as $idx => $file) {
            $uploaded = $storage->uploadReferenceImage($file, $edition->id);
            $edition->referenceImages()->create([
                'image_url' => $uploaded['url'],
                'image_path' => $uploaded['path'],
                'sort_order' => $idx,
            ]);
        }

        $this->syncPrimaryReferenceImage($edition);
        LeaderboardService::clearCache();

        return response()->json([
            'message' => 'Edisi DTI berhasil dibuat.',
            'edition' => new DtiEditionResource($edition->fresh('referenceImages')),
        ], Response::HTTP_CREATED);
    }

    public function update(
        UpdateEditionRequest $request,
        DtiEdition $edition,
        ImageStorageService $storage,
    ): JsonResponse {
        $validated = $request->validated();
        $pathsToDelete = [];

        if ($request->boolean('remove_reference_image')) {
            foreach ($edition->referenceImages()->get() as $refImg) {
                if ($refImg->image_path !== '') {
                    $pathsToDelete[] = $refImg->image_path;
                }
            }
            if ($edition->reference_image_path !== null) {
                $pathsToDelete[] = $edition->reference_image_path;
            }
            $edition->referenceImages()->delete();
        }

        $removeIds = array_map('intval', (array) ($validated['remove_reference_image_ids'] ?? []));
        if ($removeIds !== []) {
            $toRemove = $edition->referenceImages()->whereIn('id', $removeIds)->get();
            foreach ($toRemove as $refImg) {
                if ($refImg->image_path !== '') {
                    $pathsToDelete[] = $refImg->image_path;
                }
                $refImg->delete();
            }
        }

        $newFiles = [];
        if ($request->hasFile('reference_images')) {
            $files = $request->file('reference_images');
            $newFiles = is_array($files) ? $files : [$files];
        } elseif ($request->hasFile('reference_image')) {
            // Legacy single upload replaces existing reference images
            foreach ($edition->referenceImages()->get() as $refImg) {
                if ($refImg->image_path !== '') {
                    $pathsToDelete[] = $refImg->image_path;
                }
            }
            if ($edition->reference_image_path !== null) {
                $pathsToDelete[] = $edition->reference_image_path;
            }
            $edition->referenceImages()->delete();
            $newFiles = [$request->file('reference_image')];
        }

        if ($newFiles !== []) {
            $existingCount = $edition->referenceImages()->count();
            if ($existingCount + count($newFiles) > 8) {
                return response()->json([
                    'message' => 'Maksimal 8 reference visual per edisi.',
                ], Response::HTTP_UNPROCESSABLE_ENTITY);
            }

            $nextOrder = ((int) $edition->referenceImages()->max('sort_order')) + 1;
            foreach (array_values($newFiles) as $offset => $file) {
                $uploaded = $storage->uploadReferenceImage($file, $edition->id);
                $edition->referenceImages()->create([
                    'image_url' => $uploaded['url'],
                    'image_path' => $uploaded['path'],
                    'sort_order' => $nextOrder + $offset,
                ]);
            }
        }

        unset(
            $validated['reference_image'],
            $validated['reference_images'],
            $validated['remove_reference_image'],
            $validated['remove_reference_image_ids'],
        );

        $edition->update($validated);
        $this->syncPrimaryReferenceImage($edition);

        if ($pathsToDelete !== []) {
            $storage->deletePaths(array_values(array_unique($pathsToDelete)));
        }

        LeaderboardService::clearCache();

        return response()->json([
            'message' => 'Edisi DTI berhasil diperbarui.',
            'edition' => new DtiEditionResource($edition->fresh('referenceImages')),
        ]);
    }

    public function destroy(DtiEdition $edition, ImageStorageService $storage): JsonResponse
    {
        $paths = $edition->submissions()
            ->get(['image_path', 'thumbnail_path'])
            ->flatMap(fn (Submission $s) => [$s->image_path, $s->thumbnail_path])
            ->all();

        foreach ($edition->referenceImages()->pluck('image_path') as $refPath) {
            if (is_string($refPath) && $refPath !== '') {
                $paths[] = $refPath;
            }
        }

        if ($edition->reference_image_path !== null) {
            $paths[] = $edition->reference_image_path;
        }

        $edition->delete();

        $storage->deletePaths(array_values(array_unique($paths)));

        LeaderboardService::clearCache();

        return response()->json([
            'message' => 'Edisi DTI beserta seluruh file terkait berhasil dihapus.',
        ]);
    }

    public function submissions(DtiEdition $edition): JsonResponse
    {
        $submissions = $edition->submissions()
            ->with('user:id,name,email,avatar_url')
            ->orderByDesc('created_at')
            ->get()
            ->map(fn (Submission $s): array => [
                'id' => $s->id,
                'edition_id' => $s->edition_id,
                'image_url' => $s->image_url,
                'thumbnail_url' => $s->thumbnail_url,
                'image_width' => $s->image_width,
                'image_height' => $s->image_height,
                'caption' => $s->caption,
                'is_anonymous' => (bool) $s->is_anonymous,
                'is_hidden' => (bool) $s->is_hidden,
                'author' => [
                    'id' => $s->user?->id,
                    'name' => $s->user?->name ?? 'Unknown',
                    'email' => $s->user?->email ?? '',
                    'avatar_url' => $s->user?->avatar_url,
                ],
                'created_at' => $s->created_at?->toIso8601String(),
            ]);

        return response()->json([
            'submissions' => $submissions,
        ]);
    }

    public function toggleSubmissionVisibility(Request $request, Submission $submission): JsonResponse
    {
        $validated = $request->validate([
            'is_hidden' => ['sometimes', 'boolean'],
        ]);

        $nextHidden = array_key_exists('is_hidden', $validated)
            ? (bool) $validated['is_hidden']
            : ! $submission->is_hidden;

        $submission->update(['is_hidden' => $nextHidden]);

        LeaderboardService::clearCache();

        return response()->json([
            'message' => $nextHidden ? 'Karya disembunyikan dari galeri.' : 'Karya ditampilkan kembali di galeri.',
            'submission' => [
                'id' => $submission->id,
                'is_hidden' => (bool) $submission->is_hidden,
            ],
        ]);
    }

    public function overrideState(Request $request, DtiEdition $edition): JsonResponse
    {
        $validated = $request->validate([
            'action' => [
                'required',
                Rule::in([
                    'open_submissions',
                    'extend_submission_deadline',
                    'close_poll_early',
                    'open_voting',
                    'close_voting_early',
                    'set_status',
                ]),
            ],
            'days' => ['sometimes', 'integer', 'min:1', 'max:30'],
            'extend' => ['sometimes', 'boolean'],
            'status' => ['required_if:action,set_status', Rule::enum(EditionStatus::class)],
        ]);

        switch ($validated['action']) {
            case 'open_submissions':
                $edition->status = EditionStatus::SubmissionOpen;
                $edition->poll_deadline = null;
                break;

            case 'extend_submission_deadline':
                $days = (int) ($validated['days'] ?? 3);
                $base = $edition->submission_deadline->isFuture()
                    ? $edition->submission_deadline->copy()
                    : now();
                $newSubmissionDeadline = $base->addDays($days);

                $edition->submission_deadline = $newSubmissionDeadline;
                if ($edition->voting_deadline->lessThanOrEqualTo($newSubmissionDeadline)) {
                    $edition->voting_deadline = $newSubmissionDeadline->copy()->addDays(3);
                }
                $edition->poll_deadline = null;
                $edition->status = EditionStatus::SubmissionOpen;
                break;

            case 'close_poll_early':
                $shouldExtend = array_key_exists('extend', $validated)
                    ? (bool) $validated['extend']
                    : (
                        $edition->extensionVotes()->where('agree_to_extend', true)->count()
                        > $edition->extensionVotes()->where('agree_to_extend', false)->count()
                    );

                if ($shouldExtend) {
                    $newSubmissionDeadline = now()->addDays(3);
                    $edition->submission_deadline = $newSubmissionDeadline;
                    if ($edition->voting_deadline->lessThanOrEqualTo($newSubmissionDeadline)) {
                        $edition->voting_deadline = $newSubmissionDeadline->copy()->addDays(3);
                    }
                    $edition->status = EditionStatus::SubmissionOpen;
                } else {
                    $edition->status = EditionStatus::VotingOpen;
                }
                $edition->poll_deadline = null;
                break;

            case 'open_voting':
                $edition->status = EditionStatus::VotingOpen;
                $edition->poll_deadline = null;
                break;

            case 'close_voting_early':
                $edition->status = EditionStatus::Completed;
                if ($edition->voting_deadline->isFuture()) {
                    $edition->voting_deadline = now();
                }
                break;

            case 'set_status':
                $edition->status = EditionStatus::from($validated['status']);
                break;
        }

        $edition->save();

        LeaderboardService::clearCache();

        return response()->json([
            'message' => 'Status edisi berhasil diubah oleh Admin.',
            'edition' => new DtiEditionResource($edition->fresh()),
        ]);
    }

    private function syncPrimaryReferenceImage(DtiEdition $edition): void
    {
        /** @var EditionReferenceImage|null $first */
        $first = $edition->referenceImages()->first();

        $edition->update([
            'reference_image_url' => $first?->image_url,
            'reference_image_path' => $first?->image_path,
        ]);
    }

    private function generateUniqueSlug(string $title): string
    {
        $base = Str::slug($title) ?: 'dti-edition';
        $slug = $base;
        $counter = 2;

        while (DtiEdition::query()->where('slug', $slug)->exists()) {
            $slug = "{$base}-{$counter}";
            $counter++;
        }

        return $slug;
    }
}
