<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\LeaderboardService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class LeaderboardController extends Controller
{
    public function index(Request $request, LeaderboardService $leaderboardService): JsonResponse
    {
        $period = $request->query('period');

        return response()->json(
            $leaderboardService->getLeaderboard(
                $request->user(),
                is_string($period) ? $period : 'all',
            )
        );
    }
}
