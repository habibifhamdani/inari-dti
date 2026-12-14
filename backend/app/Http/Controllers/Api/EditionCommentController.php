<?php

namespace App\Http\Controllers\Api;

use App\Enums\EditionStatus;
use App\Http\Controllers\Controller;
use App\Models\DtiEdition;
use App\Models\EditionComment;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EditionCommentController extends Controller
{
    public function index(Request $request, DtiEdition $edition): JsonResponse
    {
        $viewer = $request->user();

        if ($edition->status === EditionStatus::Draft && ! ($viewer?->isAdmin() ?? false)) {
            return response()->json([
                'message' => 'Edisi tidak ditemukan.',
            ], Response::HTTP_NOT_FOUND);
        }

        $comments = $edition->comments()
            ->with('user:id,name,role,avatar_url')
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->get()
            ->map(fn (EditionComment $comment): array => $this->transformComment($comment, $viewer));

        return response()->json([
            'comments' => $comments,
        ]);
    }

    public function store(Request $request, DtiEdition $edition): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if ($edition->status === EditionStatus::Draft && ! $user->isAdmin()) {
            return response()->json([
                'message' => 'Edisi tidak ditemukan.',
            ], Response::HTTP_NOT_FOUND);
        }

        if (! $user->hasVerifiedEmail()) {
            return response()->json([
                'message' => 'Verifikasi email kamu terlebih dahulu sebelum menulis komentar.',
            ], Response::HTTP_FORBIDDEN);
        }

        if ($user->isCommentBlocked()) {
            $blacklist = $user->blacklist()->first();

            return response()->json([
                'message' => 'Akun kamu dibatasi dari menulis komentar pada edisi DTI.',
                'blacklist_level' => $blacklist?->level?->value,
                'reason' => $blacklist?->reason,
            ], Response::HTTP_FORBIDDEN);
        }

        $validated = $request->validate([
            'body' => ['required', 'string', 'min:1', 'max:1000'],
        ]);

        $body = trim($validated['body']);
        if ($body === '') {
            return response()->json([
                'message' => 'Komentar tidak boleh kosong.',
            ], Response::HTTP_UNPROCESSABLE_ENTITY);
        }

        $comment = $edition->comments()->create([
            'user_id' => $user->id,
            'body' => $body,
        ]);

        $comment->load('user:id,name,role,avatar_url');

        return response()->json([
            'message' => 'Komentar berhasil dikirim.',
            'comment' => $this->transformComment($comment, $user),
        ], Response::HTTP_CREATED);
    }

    public function destroy(Request $request, DtiEdition $edition, EditionComment $comment): JsonResponse
    {
        if ($comment->edition_id !== $edition->id) {
            return response()->json([
                'message' => 'Komentar tidak ditemukan pada edisi ini.',
            ], Response::HTTP_NOT_FOUND);
        }

        /** @var User $user */
        $user = $request->user();

        if ($comment->user_id !== $user->id && ! $user->isAdmin()) {
            return response()->json([
                'message' => 'Kamu tidak memiliki izin menghapus komentar ini.',
            ], Response::HTTP_FORBIDDEN);
        }

        $comment->delete();

        return response()->json([
            'message' => 'Komentar berhasil dihapus.',
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function transformComment(EditionComment $comment, ?User $viewer): array
    {
        $author = $comment->user;

        return [
            'id' => $comment->id,
            'edition_id' => $comment->edition_id,
            'body' => $comment->body,
            'author' => [
                'id' => $author?->id,
                'name' => $author?->name ?? 'Unknown Artist',
                'role' => $author?->role?->value ?? $author?->role ?? 'member',
                'avatar_url' => $author?->avatar_url,
            ],
            'can_delete' => $viewer !== null && ($viewer->id === $comment->user_id || $viewer->isAdmin()),
            'created_at' => $comment->created_at?->toIso8601String(),
        ];
    }
}
