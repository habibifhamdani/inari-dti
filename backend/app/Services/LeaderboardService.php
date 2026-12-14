<?php

namespace App\Services;

use App\Enums\BlacklistLevel;
use App\Enums\EditionStatus;
use App\Models\BlacklistedUser;
use App\Models\DtiEdition;
use App\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Cache;

class LeaderboardService
{
    public const CACHE_VERSION_KEY = 'inari:dti:leaderboard:ver';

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
        $current = (int) Cache::get(self::CACHE_VERSION_KEY, 1);
        Cache::forever(self::CACHE_VERSION_KEY, $current + 1);
    }

    public static function normalizePeriod(?string $period): string
    {
        if (! is_string($period)) {
            return 'all';
        }

        $trimmed = strtoupper(trim($period));
        if ($trimmed === '' || $trimmed === 'ALL') {
            return 'all';
        }

        if (preg_match('/^(\d{4})-H([12])$/', $trimmed) === 1) {
            return $trimmed;
        }

        return 'all';
    }

    public static function formatPeriodLabel(string $period): string
    {
        if ($period === 'all') {
            return 'All Time';
        }

        if (preg_match('/^(\d{4})-H([12])$/', $period, $matches) === 1) {
            $year = $matches[1];
            $half = $matches[2] === '1' ? 'First Half' : 'Second Half';

            return "{$half} {$year}";
        }

        return $period;
    }

    public static function periodKeyForDate(Carbon $date): string
    {
        $local = $date->copy()->timezone('Asia/Jakarta');
        $half = $local->month <= 6 ? 1 : 2;

        return "{$local->year}-H{$half}";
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
     * Build the seasonal placement leaderboard across completed DTI editions,
     * optionally filtered by a half-year period key (e.g. "2026-H1", "2026-H2", or "all").
     *
     * @return array{
     *     entries: array<int, array<string, mixed>>,
     *     my_standing: array<string, mixed>|null,
     *     meta: array{
     *         period: string,
     *         period_label: string,
     *         available_periods: array<int, array{key: string, label: string}>,
     *         completed_editions_count: int,
     *         total_artists_count: int,
     *         scoring_rules: array<string, int>
     *     }
     * }
     */
    public function getLeaderboard(?User $viewer = null, ?string $period = 'all'): array
    {
        $normalizedPeriod = self::normalizePeriod($period);
        $version = (int) Cache::get(self::CACHE_VERSION_KEY, 1);
        $fingerprint = $this->completedEditionsFingerprint();
        $cacheKey = "inari:dti:leaderboard:v{$version}:{$fingerprint}:{$normalizedPeriod}";

        /** @var array{
         *     entries: array<int, array<string, mixed>>,
         *     completed_editions_count: int,
         *     available_periods: array<int, array{key: string, label: string}>
         * } $computed
         */
        $computed = Cache::remember($cacheKey, now()->addMinutes(10), function () use ($normalizedPeriod): array {
            return $this->computeBaseLeaderboard($normalizedPeriod);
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
                'period' => $normalizedPeriod,
                'period_label' => self::formatPeriodLabel($normalizedPeriod),
                'available_periods' => $computed['available_periods'],
                'completed_editions_count' => $computed['completed_editions_count'],
                'total_artists_count' => count($entries),
                'scoring_rules' => self::SCORING_RULES,
            ],
        ];
    }

    /**
     * @return array{
     *     entries: array<int, array<string, mixed>>,
     *     completed_editions_count: int,
     *     available_periods: array<int, array{key: string, label: string}>
     * }
     */
    private function computeBaseLeaderboard(string $period): array
    {
        $allCompleted = DtiEdition::query()
            ->where('status', EditionStatus::Completed->value)
            ->orderBy('created_at')
            ->get();

        $periodKeys = [];
        $nowLocal = now()->timezone('Asia/Jakarta');
        $minYear = min(2026, $nowLocal->year);
        $maxYear = $nowLocal->year;
        $maxHalfForMaxYear = $nowLocal->month <= 6 ? 1 : 2;

        foreach ($allCompleted as $ed) {
            $refDate = $ed->voting_deadline ?? $ed->created_at ?? now();
            $key = self::periodKeyForDate($refDate);
            $periodKeys[$key] = true;

            $edLocal = $refDate->copy()->timezone('Asia/Jakarta');
            if ($edLocal->year < $minYear) {
                $minYear = $edLocal->year;
            }
            if ($edLocal->year > $maxYear) {
                $maxYear = $edLocal->year;
                $maxHalfForMaxYear = $edLocal->month <= 6 ? 1 : 2;
            } elseif ($edLocal->year === $maxYear && $edLocal->month > 6) {
                $maxHalfForMaxYear = 2;
            }
        }

        // Always populate continuous half-years from minYear..maxYear (so e.g. First Half 2026, Second Half 2026, First Half 2027...)
        for ($y = $minYear; $y <= $maxYear; $y++) {
            $periodKeys["{$y}-H1"] = true;
            if ($y < $maxYear || $maxHalfForMaxYear === 2) {
                $periodKeys["{$y}-H2"] = true;
            }
        }

        if ($period !== 'all') {
            $periodKeys[$period] = true;
        }

        $sortedPeriodKeys = array_keys($periodKeys);
        rsort($sortedPeriodKeys, SORT_STRING);

        $availablePeriods = [
            ['key' => 'all', 'label' => 'All Time'],
        ];
        foreach ($sortedPeriodKeys as $key) {
            $availablePeriods[] = [
                'key' => $key,
                'label' => self::formatPeriodLabel($key),
            ];
        }

        $filteredEditions = $period === 'all'
            ? $allCompleted
            : $allCompleted->filter(function (DtiEdition $ed) use ($period): bool {
                $refDate = $ed->voting_deadline ?? $ed->created_at ?? now();

                return self::periodKeyForDate($refDate) === $period;
            })->values();

        $bannedUserIds = BlacklistedUser::query()
            ->where('level', BlacklistLevel::FullBan->value)
            ->pluck('user_id')
            ->map(fn ($id): int => (int) $id)
            ->flip()
            ->all();

        /** @var array<int, array<string, mixed>> $byUser */
        $byUser = [];

        foreach ($filteredEditions as $edition) {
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
            'completed_editions_count' => $filteredEditions->count(),
            'available_periods' => $availablePeriods,
        ];
    }

    /**
     * Lightweight fingerprint of completed editions so cached periods (e.g. "all" vs "2026-H2")
     * never go stale or diverge even if edition status/deadlines change outside clearCache().
     */
    private function completedEditionsFingerprint(): string
    {
        $stats = DtiEdition::query()
            ->where('status', EditionStatus::Completed->value)
            ->selectRaw('COUNT(*) as cnt, MAX(updated_at) as max_updated')
            ->first();

        $cnt = (int) ($stats?->getAttribute('cnt') ?? 0);
        $maxUpdated = (string) ($stats?->getAttribute('max_updated') ?? 'none');

        return md5("{$cnt}|{$maxUpdated}");
    }
}
