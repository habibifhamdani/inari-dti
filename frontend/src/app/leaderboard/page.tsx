"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Award,
  CalendarRange,
  Crown,
  Flame,
  Loader2,
  Medal,
  Trophy,
} from "lucide-react";
import { Avatar } from "@/components/Avatar";
import { useAuth } from "@/context/AuthContext";
import { useLocale } from "@/context/LocaleContext";
import { api, ApiError } from "@/lib/api";
import type { LeaderboardEntry, LeaderboardResponse } from "@/types/dti";

const PODIUM_CARD_STYLES: Record<
  number,
  {
    badge: string;
    border: string;
    rankColor: string;
    order: string;
  }
> = {
  1: {
    badge: "border-[#F2761B]/60 bg-[#F2761B]/18 text-[#FFB27A]",
    border: "border-[#F2761B]/55 shadow-[0_0_48px_rgba(242,118,27,0.16)]",
    rankColor: "text-[#FFB27A]",
    order: "lg:order-2 lg:-mt-3",
  },
  2: {
    badge: "border-[#8FB0FF]/45 bg-[#5D87FF]/15 text-[#F4F7FF]",
    border: "border-[#8FB0FF]/40 shadow-[0_0_32px_rgba(93,135,255,0.12)]",
    rankColor: "text-[#8FB0FF]",
    order: "lg:order-1",
  },
  3: {
    badge: "border-[#FFB27A]/40 bg-[#FFB27A]/12 text-[#FFB27A]",
    border: "border-[#FFB27A]/35",
    rankColor: "text-[#FFB27A]",
    order: "lg:order-3",
  },
};

function PodiumBadges({ entry }: { entry: LeaderboardEntry }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
      {entry.podiums.first > 0 && (
        <span className="rounded-full border border-[#F2761B]/45 bg-[#F2761B]/15 px-2 py-0.5 font-semibold text-[#FFB27A]">
          1st ×{entry.podiums.first}
        </span>
      )}
      {entry.podiums.second > 0 && (
        <span className="rounded-full border border-[#8FB0FF]/40 bg-[#5D87FF]/15 px-2 py-0.5 font-semibold text-[#F4F7FF]">
          2nd ×{entry.podiums.second}
        </span>
      )}
      {entry.podiums.third > 0 && (
        <span className="rounded-full border border-[#FFB27A]/35 bg-[#FFB27A]/10 px-2 py-0.5 font-semibold text-[#FFB27A]">
          3rd ×{entry.podiums.third}
        </span>
      )}
      {entry.podiums.honorable_mention > 0 && (
        <span className="rounded-full border border-white/15 bg-white/5 px-2 py-0.5 text-[#AEB9D2]">
          HM ×{entry.podiums.honorable_mention}
        </span>
      )}
      {entry.podiums.first === 0 &&
        entry.podiums.second === 0 &&
        entry.podiums.third === 0 &&
        entry.podiums.honorable_mention === 0 && (
          <span className="text-[#AEB9D2]/60">—</span>
        )}
    </div>
  );
}

export default function LeaderboardPage() {
  const { user } = useAuth();
  const { locale, t } = useLocale();
  const [selectedPeriod, setSelectedPeriod] = useState<string>("all");

  const formatPeriodOptionLabel = (key: string, fallback: string) => {
    if (locale !== "id") return fallback;
    if (key === "all") return "Semua Waktu";
    const m = /^(\d{4})-H([12])$/.exec(key);
    if (m) return `Semester ${m[2]} ${m[1]}`;
    return fallback;
  };
  const [data, setData] = useState<LeaderboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await api.leaderboard.get(selectedPeriod);
        if (active) {
          setError(null);
          setData(res);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof ApiError
              ? err.message
              : "Gagal memuat klasemen Leaderboard."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [user?.id, selectedPeriod]);

  const entries = data?.entries ?? [];
  const topThree = entries.slice(0, 3);
  const myStanding = data?.my_standing ?? null;
  const availablePeriods = data?.meta.available_periods ?? [
    { key: "all", label: "All Time" },
  ];
  const periodLabel = data?.meta.period_label ?? "All Time";
  const rules = data?.meta.scoring_rules ?? {
    first: 10,
    second: 7,
    third: 5,
    honorable_mention: 3,
    participant: 1,
  };

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-12 sm:px-6">
      {/* Header */}
      <section className="cosmos-starfield space-y-5 border-b border-white/[0.08] pb-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <h1 className="text-3xl font-bold tracking-[-0.03em] text-[#F4F7FF] sm:text-5xl">
              Season Leaderboard
            </h1>
            <p className="max-w-xl text-sm text-[#AEB9D2] sm:text-base">
              {t(
                "Placement points and participation tallied across completed DTI editions.",
                "Akumulasi placement points dan partisipasi dari edisi DTI yang selesai."
              )}
            </p>
          </div>

          {data && (
            <div className="flex shrink-0 items-center gap-4 text-right font-mono text-xs text-[#AEB9D2]">
              <div className="fansky-rail pl-3 text-left">
                <div className="text-[10px] uppercase text-[#8FB0FF]">
                  {t("Completed Editions", "Edisi Selesai")}
                </div>
                <div className="text-lg font-bold text-[#F4F7FF]">
                  {data.meta.completed_editions_count}
                </div>
              </div>
              <div className="fansky-rail pl-3 text-left">
                <div className="text-[10px] uppercase text-[#8FB0FF]">
                  {t("Active Artists", "Artist Aktif")}
                </div>
                <div className="text-lg font-bold text-[#F4F7FF]">
                  {data.meta.total_artists_count}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Period Filter (All Time / First Half YYYY / Second Half YYYY) */}
        <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            <span className="mr-1 inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-[#8FB0FF]">
              <CalendarRange className="h-3.5 w-3.5" />
              {t("Period:", "Periode:")}
            </span>
            {availablePeriods.length <= 6 ? (
              availablePeriods.map((opt) => {
                const isActive = selectedPeriod === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => {
                      if (opt.key !== selectedPeriod) {
                        setLoading(true);
                        setSelectedPeriod(opt.key);
                      }
                    }}
                    className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                      isActive
                        ? "border-[#8FB0FF]/60 bg-[#5D87FF]/20 text-[#F4F7FF]"
                        : "border-white/12 bg-[#0D1326]/70 text-[#AEB9D2] hover:border-[#8FB0FF]/40 hover:text-[#F4F7FF]"
                    }`}
                  >
                    {formatPeriodOptionLabel(opt.key, opt.label)}
                  </button>
                );
              })
            ) : (
              <select
                value={selectedPeriod}
                onChange={(e) => {
                  setLoading(true);
                  setSelectedPeriod(e.target.value);
                }}
                aria-label={t("Filter Season Period", "Filter Periode Season Leaderboard")}
                className="rounded-full border border-white/15 bg-[#0D1326] px-4 py-1.5 text-xs font-semibold text-[#F4F7FF] focus:border-[#8FB0FF]/60 focus:outline-none"
              >
                {availablePeriods.map((opt) => (
                  <option key={opt.key} value={opt.key}>
                    {formatPeriodOptionLabel(opt.key, opt.label)}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Scoring Breakdown Legend */}
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#AEB9D2]">
            <span className="rounded-full border border-[#F2761B]/40 bg-[#F2761B]/12 px-2 py-0.5 font-mono text-[#FFB27A]">
              1st +{rules.first}
            </span>
            <span className="rounded-full border border-[#8FB0FF]/35 bg-[#5D87FF]/12 px-2 py-0.5 font-mono text-[#F4F7FF]">
              2nd +{rules.second}
            </span>
            <span className="rounded-full border border-[#FFB27A]/35 bg-[#FFB27A]/10 px-2 py-0.5 font-mono text-[#FFB27A]">
              3rd +{rules.third}
            </span>
            <span className="rounded-full border border-white/15 bg-white/5 px-2 py-0.5 font-mono text-[#AEB9D2]">
              Top 6 +{rules.honorable_mention}
            </span>
            <span className="rounded-full border border-white/15 bg-white/5 px-2 py-0.5 font-mono text-[#AEB9D2]">
              {t("Entry", "Submit")} +{rules.participant}
            </span>
          </div>
        </div>
      </section>

      {error && (
        <div className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      )}

      {/* Logged-in Artist Standing Strip */}
      {myStanding && (
        <section
          className="fansky-rail fansky-rail-warm flex flex-col justify-between gap-4 bg-[#0D1326]/80 p-5 sm:flex-row sm:items-center"
          data-active="true"
        >
          <div className="flex items-center gap-3.5">
            <Avatar
              src={myStanding.user.avatar_url}
              name={myStanding.user.name}
              size="md"
            />
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[#FFB27A]">
                {t("Your Current Standing", "Posisi Kamu Saat Ini")}
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-2">
                <span className="text-lg font-bold text-[#F4F7FF]">
                  {myStanding.user.name}
                </span>
                <span className="rounded-full border border-[#F2761B]/45 bg-[#F2761B]/15 px-2.5 py-0.5 font-mono text-xs font-bold text-[#FFB27A]">
                  {myStanding.rank
                    ? `Rank #${myStanding.rank}`
                    : t("Unranked", "Belum Berperingkat")}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 font-mono">
            <div>
              <div className="text-[10px] uppercase text-[#AEB9D2]">
                {t("Editions", "DTI Diikuti")}
              </div>
              <div className="text-base font-bold text-[#F4F7FF]">
                {myStanding.editions_participated}
              </div>
            </div>
            <div>
              <div className="text-[10px] uppercase text-[#AEB9D2]">
                Vote Pts
              </div>
              <div className="text-base font-bold text-[#8FB0FF]">
                {myStanding.total_vote_points}
              </div>
            </div>
            <div>
              <div className="text-[10px] uppercase text-[#FFB27A]">
                {t("Season Points", "Poin Musim")}
              </div>
              <div className="text-2xl font-bold text-[#F4F7FF]">
                {myStanding.season_points}
              </div>
            </div>
          </div>
        </section>
      )}

      {loading ? (
        <div className="flex items-center gap-2.5 py-16 text-sm text-[#AEB9D2]">
          <Loader2 className="h-4 w-4 animate-spin text-[#8FB0FF]" />
          {t("Calculating standings...", "Menghitung poin Season Leaderboard...")}
        </div>
      ) : entries.length === 0 ? (
        <div className="fansky-rail bg-[#0D1326]/55 px-6 py-16 text-center">
          <Trophy className="mx-auto h-8 w-8 text-[#8FB0FF]" />
          <h2 className="mt-4 text-lg font-bold text-[#F4F7FF]">
            {t("No Completed Editions", "Belum Ada Edisi Selesai")} (
            {formatPeriodOptionLabel(selectedPeriod, periodLabel)})
          </h2>
          <p className="mx-auto mt-1.5 max-w-sm text-sm text-[#AEB9D2]">
            {selectedPeriod === "all"
              ? t(
                  "Standings populate automatically once the first edition finishes voting.",
                  "Klasemen otomatis terisi setelah edisi pertama selesai voting."
                )
              : t(
                  `No completed editions found in ${periodLabel}.`,
                  `Belum ada edisi yang selesai pada periode ${formatPeriodOptionLabel(
                    selectedPeriod,
                    periodLabel
                  )}.`
                )}
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              href="/active"
              className="rounded-[17.5px] bg-[#F2761B] px-6 py-2.5 text-sm font-semibold text-[#070B18] transition-colors hover:bg-[#ff852d]"
            >
              {t("Active Edition", "Edisi Aktif")}
            </Link>
            <Link
              href="/"
              className="rounded-[17.5px] border border-white/25 px-5 py-2.5 text-sm font-semibold text-[#F4F7FF] hover:border-[#8FB0FF]/60"
            >
              {t("View Tour", "Lihat Tur")}
            </Link>
          </div>
        </div>
      ) : (
        <>
          {/* Top 3 Spotlight */}
          {topThree.length > 0 && (
            <section className="space-y-5">
              <div className="flex items-center gap-2">
                <Crown className="h-5 w-5 text-[#FFB27A]" />
                <h2 className="text-xl font-bold tracking-[-0.02em] text-[#F4F7FF]">
                  {t("Top Artists", "Top Artists · Musim Ini")}
                </h2>
              </div>

              <div className="grid grid-cols-1 gap-5 lg:grid-cols-3 lg:items-start">
                {topThree.map((entry) => {
                  const rank = entry.rank ?? 3;
                  const style = PODIUM_CARD_STYLES[rank] ?? PODIUM_CARD_STYLES[3];

                  return (
                    <article
                      key={entry.user.id}
                      className={`rounded-2xl border bg-[#0D1326]/85 p-6 transition-transform hover:-translate-y-0.5 ${style.border} ${style.order}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-xs font-bold uppercase ${style.badge}`}
                        >
                          <Medal className="h-3.5 w-3.5" />
                          Rank #{rank}
                        </span>
                        <div className="text-right font-mono">
                          <span className={`text-2xl font-bold ${style.rankColor}`}>
                            {entry.season_points}
                          </span>{" "}
                          <span className="text-xs text-[#AEB9D2]">pts</span>
                        </div>
                      </div>

                      <div className="mt-5 flex items-center gap-3.5">
                        <Avatar
                          src={entry.user.avatar_url}
                          name={entry.user.name}
                          size="lg"
                        />
                        <div className="min-w-0 flex-1">
                          <h3 className="truncate text-lg font-bold text-[#F4F7FF]">
                            {entry.user.name}
                          </h3>
                          <p className="text-xs text-[#AEB9D2]">
                            {entry.editions_participated}{" "}
                            {t("editions", "DTI diikuti")} ·{" "}
                            {entry.total_vote_points} vote pts
                          </p>
                        </div>
                      </div>

                      <div className="mt-5 border-t border-white/[0.06] pt-4">
                        <PodiumBadges entry={entry} />
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          {/* Full Standings List (Frameless Left-Rail Rows) */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Award className="h-5 w-5 text-[#8FB0FF]" />
                <h2 className="text-lg font-bold tracking-[-0.02em] text-[#F4F7FF]">
                  {t("Full Standings", "Klasemen Lengkap")}
                </h2>
              </div>
              <span className="font-mono text-xs text-[#AEB9D2]">
                {t(
                  "Tie-breaker: 1st Podiums → Top 3 → Total Vote Pts → Editions",
                  "Tie-breaker: 1st Podium → Top 3 → Total Vote Pts → DTI Diikuti"
                )}
              </span>
            </div>

            <div className="space-y-2">
              {entries.map((entry) => {
                const isMe = user?.id === entry.user.id;
                return (
                  <div
                    key={entry.user.id}
                    data-active={isMe}
                    className={`fansky-rail flex flex-col justify-between gap-3 px-4 py-3.5 sm:flex-row sm:items-center ${
                      isMe
                        ? "fansky-rail-warm bg-[#F2761B]/10"
                        : "bg-[#0D1326]/40 hover:bg-[#0D1326]/75"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3.5">
                      <span
                        className={`w-9 shrink-0 font-mono text-sm font-bold ${
                          entry.rank === 1
                            ? "text-[#FFB27A]"
                            : entry.rank && entry.rank <= 3
                            ? "text-[#8FB0FF]"
                            : "text-[#AEB9D2]"
                        }`}
                      >
                        #{entry.rank}
                      </span>

                      <Avatar
                        src={entry.user.avatar_url}
                        name={entry.user.name}
                        size="sm"
                      />

                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-bold text-[#F4F7FF]">
                            {entry.user.name}
                          </span>
                          {isMe && (
                            <span className="rounded-full border border-[#F2761B]/45 bg-[#F2761B]/15 px-2 py-0.5 text-[10px] font-semibold text-[#FFB27A]">
                              You
                            </span>
                          )}
                        </div>
                        <div className="mt-1 sm:hidden">
                          <PodiumBadges entry={entry} />
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-6 pl-12 sm:justify-end sm:pl-0">
                      <div className="hidden sm:block">
                        <PodiumBadges entry={entry} />
                      </div>

                      <div className="flex items-center gap-5 font-mono text-xs">
                        <div className="text-right">
                          <div className="text-[10px] text-[#AEB9D2]">DTI</div>
                          <div className="font-semibold text-[#F4F7FF]">
                            {entry.editions_participated}
                          </div>
                        </div>

                        <div className="text-right">
                          <div className="text-[10px] text-[#AEB9D2]">Vote Pts</div>
                          <div className="font-semibold text-[#8FB0FF]">
                            {entry.total_vote_points}
                          </div>
                        </div>

                        <div className="min-w-[64px] text-right">
                          <div className="inline-flex items-center gap-1 text-[10px] text-[#FFB27A]">
                            <Flame className="h-3 w-3" />
                            {t("PTS", "POIN")}
                          </div>
                          <div className="text-base font-bold text-[#F4F7FF]">
                            {entry.season_points}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
