<?php

namespace Tests\Feature;

use App\Enums\BlacklistLevel;
use App\Enums\EditionStatus;
use App\Enums\UserRole;
use App\Models\BlacklistedUser;
use App\Models\DtiEdition;
use App\Models\Submission;
use App\Models\User;
use App\Models\Vote;
use App\Services\LeaderboardService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class LeaderboardTest extends TestCase
{
    use RefreshDatabase;

    public function test_leaderboard_accumulates_placement_points_from_completed_editions_only(): void
    {
        LeaderboardService::clearCache();

        $admin = User::factory()->create(['role' => UserRole::Admin]);
        $alice = User::factory()->create(['name' => 'Alice']);
        $bob = User::factory()->create(['name' => 'Bob']);
        $carol = User::factory()->create(['name' => 'Carol']);
        $banned = User::factory()->create(['name' => 'Banned Artist']);
        $newcomer = User::factory()->create(['name' => 'Newcomer']);
        $voter1 = User::factory()->create(['name' => 'Voter One']);
        $voter2 = User::factory()->create(['name' => 'Voter Two']);

        BlacklistedUser::query()->create([
            'user_id' => $banned->id,
            'level' => BlacklistLevel::FullBan,
            'reason' => 'Spam',
            'blacklisted_by' => $admin->id,
        ]);

        // Completed Edition 1: Alice #1 (10 pts), Bob #2 (7 pts), Carol #3 (5 pts), Banned hidden/banned
        $ed1 = DtiEdition::query()->create([
            'title' => 'Edition One',
            'slug' => 'edition-one',
            'prompt' => 'Draw a star.',
            'status' => EditionStatus::Completed,
            'submission_deadline' => now()->subDays(10),
            'voting_deadline' => now()->subDays(5),
        ]);

        $s1Alice = Submission::query()->create([
            'edition_id' => $ed1->id,
            'user_id' => $alice->id,
            'image_url' => 'https://cdn.example.com/1a.png',
            'thumbnail_url' => 'https://cdn.example.com/1a-t.webp',
            'image_path' => 'editions/1/submissions/1/a.png',
            'thumbnail_path' => 'editions/1/thumbnails/1/a.webp',
        ]);
        $s1Bob = Submission::query()->create([
            'edition_id' => $ed1->id,
            'user_id' => $bob->id,
            'image_url' => 'https://cdn.example.com/1b.png',
            'thumbnail_url' => 'https://cdn.example.com/1b-t.webp',
            'image_path' => 'editions/1/submissions/2/b.png',
            'thumbnail_path' => 'editions/1/thumbnails/2/b.webp',
        ]);
        $s1Carol = Submission::query()->create([
            'edition_id' => $ed1->id,
            'user_id' => $carol->id,
            'image_url' => 'https://cdn.example.com/1c.png',
            'thumbnail_url' => 'https://cdn.example.com/1c-t.webp',
            'image_path' => 'editions/1/submissions/3/c.png',
            'thumbnail_path' => 'editions/1/thumbnails/3/c.webp',
        ]);
        $s1Banned = Submission::query()->create([
            'edition_id' => $ed1->id,
            'user_id' => $banned->id,
            'image_url' => 'https://cdn.example.com/1x.png',
            'thumbnail_url' => 'https://cdn.example.com/1x-t.webp',
            'image_path' => 'editions/1/submissions/4/x.png',
            'thumbnail_path' => 'editions/1/thumbnails/4/x.webp',
        ]);

        Vote::query()->create(['edition_id' => $ed1->id, 'voter_id' => $voter1->id, 'submission_id' => $s1Alice->id, 'tier_points' => 5]);
        Vote::query()->create(['edition_id' => $ed1->id, 'voter_id' => $voter2->id, 'submission_id' => $s1Alice->id, 'tier_points' => 5]);
        Vote::query()->create(['edition_id' => $ed1->id, 'voter_id' => $voter1->id, 'submission_id' => $s1Bob->id, 'tier_points' => 4]);
        Vote::query()->create(['edition_id' => $ed1->id, 'voter_id' => $voter1->id, 'submission_id' => $s1Carol->id, 'tier_points' => 3]);
        Vote::query()->create(['edition_id' => $ed1->id, 'voter_id' => $voter1->id, 'submission_id' => $s1Banned->id, 'tier_points' => 2]);

        // Completed Edition 2: Bob #1 (10 pts -> total 17), Alice #2 (7 pts -> total 17, tie-breaker: equal 1st & top3, Alice has more vote pts: 10+4=14 vs Bob 4+5=9!)
        $ed2 = DtiEdition::query()->create([
            'title' => 'Edition Two',
            'slug' => 'edition-two',
            'prompt' => 'Draw a moon.',
            'status' => EditionStatus::Completed,
            'submission_deadline' => now()->subDays(4),
            'voting_deadline' => now()->subDay(),
        ]);

        $s2Bob = Submission::query()->create([
            'edition_id' => $ed2->id,
            'user_id' => $bob->id,
            'image_url' => 'https://cdn.example.com/2b.png',
            'thumbnail_url' => 'https://cdn.example.com/2b-t.webp',
            'image_path' => 'editions/2/submissions/2/b.png',
            'thumbnail_path' => 'editions/2/thumbnails/2/b.webp',
        ]);
        $s2Alice = Submission::query()->create([
            'edition_id' => $ed2->id,
            'user_id' => $alice->id,
            'image_url' => 'https://cdn.example.com/2a.png',
            'thumbnail_url' => 'https://cdn.example.com/2a-t.webp',
            'image_path' => 'editions/2/submissions/1/a.png',
            'thumbnail_path' => 'editions/2/thumbnails/1/a.webp',
        ]);
        // Hidden submission by Carol should not count toward Carol's points/participations
        Submission::query()->create([
            'edition_id' => $ed2->id,
            'user_id' => $carol->id,
            'image_url' => 'https://cdn.example.com/2c.png',
            'thumbnail_url' => 'https://cdn.example.com/2c-t.webp',
            'image_path' => 'editions/2/submissions/3/c.png',
            'thumbnail_path' => 'editions/2/thumbnails/3/c.webp',
            'is_hidden' => true,
        ]);

        Vote::query()->create(['edition_id' => $ed2->id, 'voter_id' => $voter1->id, 'submission_id' => $s2Bob->id, 'tier_points' => 5]);
        Vote::query()->create(['edition_id' => $ed2->id, 'voter_id' => $voter1->id, 'submission_id' => $s2Alice->id, 'tier_points' => 4]);

        // Ongoing VotingOpen Edition 3: MUST NOT count yet!
        $ed3 = DtiEdition::query()->create([
            'title' => 'Ongoing Edition',
            'slug' => 'ongoing-edition',
            'prompt' => 'Draw a forest.',
            'status' => EditionStatus::VotingOpen,
            'submission_deadline' => now()->subHour(),
            'voting_deadline' => now()->addDays(2),
        ]);
        $s3Newcomer = Submission::query()->create([
            'edition_id' => $ed3->id,
            'user_id' => $newcomer->id,
            'image_url' => 'https://cdn.example.com/3n.png',
            'thumbnail_url' => 'https://cdn.example.com/3n-t.webp',
            'image_path' => 'editions/3/submissions/5/n.png',
            'thumbnail_path' => 'editions/3/thumbnails/5/n.webp',
        ]);
        Vote::query()->create(['edition_id' => $ed3->id, 'voter_id' => $voter1->id, 'submission_id' => $s3Newcomer->id, 'tier_points' => 5]);

        // Guest request
        $guestResp = $this->getJson('/api/leaderboard');
        $guestResp->assertOk()
            ->assertJsonPath('meta.completed_editions_count', 2)
            ->assertJsonPath('meta.total_artists_count', 3)
            ->assertJsonPath('my_standing', null)
            ->assertJsonCount(3, 'entries')
            ->assertJsonPath('entries.0.user.name', 'Alice')
            ->assertJsonPath('entries.0.rank', 1)
            ->assertJsonPath('entries.0.season_points', 17)
            ->assertJsonPath('entries.0.total_vote_points', 14)
            ->assertJsonPath('entries.0.editions_participated', 2)
            ->assertJsonPath('entries.0.podiums.first', 1)
            ->assertJsonPath('entries.0.podiums.second', 1)
            ->assertJsonPath('entries.1.user.name', 'Bob')
            ->assertJsonPath('entries.1.rank', 2)
            ->assertJsonPath('entries.1.season_points', 17)
            ->assertJsonPath('entries.1.total_vote_points', 9)
            ->assertJsonPath('entries.2.user.name', 'Carol')
            ->assertJsonPath('entries.2.rank', 3)
            ->assertJsonPath('entries.2.season_points', 5)
            ->assertJsonPath('entries.2.editions_participated', 1);

        // Authenticated newcomer with 0 completed participations still gets my_standing at 0 pts
        $newcomerResp = $this->actingAs($newcomer, 'sanctum')->getJson('/api/leaderboard');
        $newcomerResp->assertOk()
            ->assertJsonPath('my_standing.rank', null)
            ->assertJsonPath('my_standing.season_points', 0)
            ->assertJsonPath('my_standing.editions_participated', 0);

        // Authenticated ranked artist gets their own ranked row in my_standing
        $aliceResp = $this->actingAs($alice, 'sanctum')->getJson('/api/leaderboard');
        $aliceResp->assertOk()
            ->assertJsonPath('my_standing.rank', 1)
            ->assertJsonPath('my_standing.season_points', 17);
    }

    public function test_leaderboard_filters_by_half_year_period(): void
    {
        LeaderboardService::clearCache();

        $alice = User::factory()->create(['name' => 'Alice H1']);
        $bob = User::factory()->create(['name' => 'Bob H2']);
        $voter = User::factory()->create(['name' => 'Voter']);

        $edH1 = DtiEdition::query()->create([
            'title' => 'First Half 2026 Edition',
            'slug' => 'h1-2026',
            'prompt' => 'Spring art.',
            'status' => EditionStatus::Completed,
            'submission_deadline' => '2026-03-10 10:00:00',
            'voting_deadline' => '2026-03-20 10:00:00',
        ]);
        $subAlice = Submission::query()->create([
            'edition_id' => $edH1->id,
            'user_id' => $alice->id,
            'image_url' => 'https://cdn.example.com/h1.png',
            'thumbnail_url' => 'https://cdn.example.com/h1.webp',
            'image_path' => 'editions/10/submissions/1/h1.png',
            'thumbnail_path' => 'editions/10/thumbnails/1/h1.webp',
        ]);
        Vote::query()->create([
            'edition_id' => $edH1->id,
            'voter_id' => $voter->id,
            'submission_id' => $subAlice->id,
            'tier_points' => 5,
        ]);

        $edH2 = DtiEdition::query()->create([
            'title' => 'Second Half 2026 Edition',
            'slug' => 'h2-2026',
            'prompt' => 'Autumn art.',
            'status' => EditionStatus::Completed,
            'submission_deadline' => '2026-09-10 10:00:00',
            'voting_deadline' => '2026-09-20 10:00:00',
        ]);
        $subBob = Submission::query()->create([
            'edition_id' => $edH2->id,
            'user_id' => $bob->id,
            'image_url' => 'https://cdn.example.com/h2.png',
            'thumbnail_url' => 'https://cdn.example.com/h2.webp',
            'image_path' => 'editions/11/submissions/2/h2.png',
            'thumbnail_path' => 'editions/11/thumbnails/2/h2.webp',
        ]);
        Vote::query()->create([
            'edition_id' => $edH2->id,
            'voter_id' => $voter->id,
            'submission_id' => $subBob->id,
            'tier_points' => 5,
        ]);

        $this->getJson('/api/leaderboard?period=2026-H1')
            ->assertOk()
            ->assertJsonPath('meta.period', '2026-H1')
            ->assertJsonPath('meta.period_label', 'First Half 2026')
            ->assertJsonPath('meta.completed_editions_count', 1)
            ->assertJsonCount(1, 'entries')
            ->assertJsonPath('entries.0.user.name', 'Alice H1')
            ->assertJsonPath('entries.0.season_points', 10);

        $this->getJson('/api/leaderboard?period=2026-H2')
            ->assertOk()
            ->assertJsonPath('meta.period', '2026-H2')
            ->assertJsonPath('meta.period_label', 'Second Half 2026')
            ->assertJsonPath('meta.completed_editions_count', 1)
            ->assertJsonCount(1, 'entries')
            ->assertJsonPath('entries.0.user.name', 'Bob H2')
            ->assertJsonPath('entries.0.season_points', 10);

        $this->getJson('/api/leaderboard?period=2027-H1')
            ->assertOk()
            ->assertJsonPath('meta.period', '2027-H1')
            ->assertJsonPath('meta.period_label', 'First Half 2027')
            ->assertJsonPath('meta.completed_editions_count', 0)
            ->assertJsonCount(0, 'entries');
    }

    public function test_all_time_leaderboard_refreshes_immediately_after_admin_edition_status_toggle(): void
    {
        LeaderboardService::clearCache();

        $admin = User::factory()->create(['role' => UserRole::Admin]);
        $artist = User::factory()->create(['name' => 'Toggle Artist']);
        $voter = User::factory()->create(['name' => 'Voter']);

        $edition = DtiEdition::query()->create([
            'title' => 'Toggle Edition',
            'slug' => 'dti-test-toggle',
            'prompt' => 'Test prompt.',
            'status' => EditionStatus::Completed,
            'submission_deadline' => '2026-11-10 10:00:00',
            'voting_deadline' => '2026-11-20 10:00:00',
        ]);

        $sub = Submission::query()->create([
            'edition_id' => $edition->id,
            'user_id' => $artist->id,
            'image_url' => 'https://cdn.example.com/toggle.png',
            'thumbnail_url' => 'https://cdn.example.com/toggle.webp',
            'image_path' => 'editions/99/submissions/1/toggle.png',
            'thumbnail_path' => 'editions/99/thumbnails/1/toggle.webp',
        ]);

        Vote::query()->create([
            'edition_id' => $edition->id,
            'voter_id' => $voter->id,
            'submission_id' => $sub->id,
            'tier_points' => 5,
        ]);

        // 1. Move completed -> draft via admin update endpoint
        $this->actingAs($admin)
            ->putJson("/api/admin/editions/{$edition->id}", [
                'status' => EditionStatus::Draft->value,
            ])
            ->assertOk();

        // 2. Prime "all" cache while edition is draft (empty)
        $this->getJson('/api/leaderboard?period=all')
            ->assertOk()
            ->assertJsonPath('meta.completed_editions_count', 0)
            ->assertJsonCount(0, 'entries');

        // 3. Move draft -> completed via admin update endpoint
        $this->actingAs($admin)
            ->putJson("/api/admin/editions/{$edition->id}", [
                'status' => EditionStatus::Completed->value,
            ])
            ->assertOk();

        // 4. Both "all" and "2026-H2" must immediately show the artist
        $this->getJson('/api/leaderboard?period=all')
            ->assertOk()
            ->assertJsonPath('meta.completed_editions_count', 1)
            ->assertJsonCount(1, 'entries')
            ->assertJsonPath('entries.0.user.name', 'Toggle Artist');

        $this->getJson('/api/leaderboard?period=2026-H2')
            ->assertOk()
            ->assertJsonPath('meta.completed_editions_count', 1)
            ->assertJsonCount(1, 'entries')
            ->assertJsonPath('entries.0.user.name', 'Toggle Artist');
    }
}
