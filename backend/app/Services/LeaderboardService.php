<?php

namespace App\Services;

use App\Enums\BlacklistLevel;
use App\Enums\EditionStatus;
use App\Models\BlacklistedUser;
use App\Models\DtiEdition;
use App\Models\User;
use Illuminate\Support\Facades\Cache;

class LeaderboardService
{
    public const CACHE_KEY = 'inari:dti:leaderboard:v1';

    public const SCORING_RULES = [
        'first' => 10,
        'second' => 7,
        'third' => 5,
        'honorable_mention' => 3,
        'participant' => 1,
    ];

    public function __construct(private readonly StandingsService $standingsService) {}

    public static function clearCache(): void
    {
        Cache::forget(self::CACHE_KEY);
    }

    public static function pointsForRank(int $rank): int
    {
        return match (true) {
            $rank === 1 => self::SCORING_RULES['first'],
            $rank === 2 => self::SCORING_RULES['second'],
            $rank === 3 => self::SCORING_RULES['third'],
            $rank >= 4 && $rank <= 6 => self::SCORING_RULES['honorable_mention'],
            default => self::SCORING_RULES['participant'],
        };
    }

    /**
     * Build the seasonal placement leaderboard across all completed DTI editions.
     *
     * @return array{
     *     entries: array<int, array<string, mixed>>,
     *     my_standing: array<string, mixed>|null,
     *     meta: array{
     *         completed_editions_count: int,
     *         total_artists_count: int,
     *         scoring_rules: array<string, int>
     *     }
     * }
     */
    public function getLeaderboard(?User $viewer = null): array
    {
        /** @var array{entries: array<int, array<string, mixed>>, completed_editions_count: int} $computed */
        $computed = Cache::remember(self::CACHE_KEY, now()->addMinutes(10), function (): array {
            return $this->computeBaseLeaderboard();
        });

        $entries = $computed['entries'];
        $myStanding = null;

        if ($viewer !== null && ! $viewer->isFullyBanned()) {
            foreach ($entries as $entry) {
                if ((int) ($entry['user']['id'] ?? 0) === $viewer->id) {
                    $myStanding = $entry;
                    break;
                }
            }

            if ($myStanding === null) {
                $myStanding = [
                    'rank' => null,
                    'user' => [
                        'id' => $viewer->id,
                        'name' => $viewer->name,
                        'avatar_url' => $viewer->avatar_url,
                    ],
                    'season_points' => 0,
                    'editions_participated' => 0,
                    'total_vote_points' => 0,
                    'best_rank' => null,
                    'podiums' => [
                        'first' => 0,
                        'second' => 0,
                        'third' => 0,
                        'honorable_mention' => 0,
                    ],
                    'tiers' => [
                        'netherite' => 0,
                        'diamond' => 0,
                        'gold' => 0,
                    ],
                ];
            }
        }

        return [
            'entries' => $entries,
            'my_standing' => $myStanding,
            'meta' => [
                'completed_editions_count' => $computed['completed_editions_count'],
                'total_artists_count' => count($entries),
                'scoring_rules' => self::SCORING_RULES,
            ],
        ];
    }

    /**
     * @return array{entries: array<int, array<string, mixed>>, completed_editions_count: int}
     */
    private function computeBaseLeaderboard(): array
    {
        $completedEditions = DtiEdition::query()
            ->where('status', EditionStatus::Completed->value)
            ->orderBy('created_at')
            ->get();

        $bannedUserIds = BlacklistedUser::query()
            ->where('level', BlacklistLevel::FullBan->value)
            ->pluck('user_id')
            ->map(fn ($id): int => (int) $id)
            ->flip()
            ->all();

        /** @var array<int, array<string, mixed>> $byUser */
        $byUser = [];

        foreach ($completedEditions as $edition) {
            $result = $this->standingsService->getStandings($edition);

            foreach ($result['standings'] as $row) {
                $authorId = (int) ($row['author']['id'] ?? 0);
                if ($authorId === 0 || isset($bannedUserIds[$authorId])) {
                    continue;
                }

                $editionRank = (int) $row['rank'];
                $placementPoints = self::pointsForRank($editionRank);
                $votePoints = (int) ($row['total_points'] ?? 0);
                $breakdown = $row['breakdown'] ?? [];

                if (! isset($byUser[$authorId])) {
                    $byUser[$authorId] = [
                        'user' => [
                            'id' => $authorId,
                            'name' => $row['author']['name'] ?? 'Unknown Artist',
                            'avatar_url' => $row['author']['avatar_url'] ?? null,
                        ],
                        'season_points' => 0,
                        'editions_participated' => 0,
                        'total_vote_points' => 0,
                        'best_rank' => $editionRank,
                        'podiums' => [
                            'first' => 0,
                            'second' => 0,
                            'third' => 0,
                            'honorable_mention' => 0,
                        ],
                        'tiers' => [
                            'netherite' => 0,
                            'diamond' => 0,
                            'gold' => 0,
                        ],
                    ];
                }

                $byUser[$authorId]['season_points'] += $placementPoints;
                $byUser[$authorId]['editions_participated'] += 1;
                $byUser[$authorId]['total_vote_points'] += $votePoints;
                $byUser[$authorId]['best_rank'] = min((int) $byUser[$authorId]['best_rank'], $editionRank);
                $byUser[$authorId]['tiers']['netherite'] += (int) ($breakdown['netherite'] ?? 0);
                $byUser[$authorId]['tiers']['diamond'] += (int) ($breakdown['diamond'] ?? 0);
                $byUser[$authorId]['tiers']['gold'] += (int) ($breakdown['gold'] ?? 0);

                if ($editionRank === 1) {
                    $byUser[$authorId]['podiums']['first'] += 1;
                } elseif ($editionRank === 2) {
                    $byUser[$authorId]['podiums']['second'] += 1;
                } elseif ($editionRank === 3) {
                    $byUser[$authorId]['podiums']['third'] += 1;
                } elseif ($editionRank <= 6) {
                    $byUser[$authorId]['podiums']['honorable_mention'] += 1;
                }
            }
        }

        $entries = array_values($byUser);

        usort($entries, function (array $a, array $b): int {
            if ($a['season_points'] !== $b['season_points']) {
                return $b['season_points'] <=> $a['season_points'];
            }

            if ($a['podiums']['first'] !== $b['podiums']['first']) {
                return $b['podiums']['first'] <=> $a['podiums']['first'];
            }

            $aTop3 = $a['podiums']['first'] + $a['podiums']['second'] + $a['podiums']['third'];
            $bTop3 = $b['podiums']['first'] + $b['podiums']['second'] + $b['podiums']['third'];
            if ($aTop3 !== $bTop3) {
                return $bTop3 <=> $aTop3;
            }

            if ($a['total_vote_points'] !== $b['total_vote_points']) {
                return $b['total_vote_points'] <=> $a['total_vote_points'];
            }

            if ($a['editions_participated'] !== $b['editions_participated']) {
                return $b['editions_participated'] <=> $a['editions_participated'];
            }

            return strcasecmp((string) $a['user']['name'], (string) $b['user']['name']);
        });

        foreach ($entries as $index => &$entry) {
            $entry['rank'] = $index + 1;
        }
        unset($entry);

        return [
            'entries' => $entries,
            'completed_editions_count' => $completedEditions->count(),
        ];
    }
}
