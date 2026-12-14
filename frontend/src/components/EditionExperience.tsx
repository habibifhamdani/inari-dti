"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  ImageIcon,
  Info,
  Loader2,
  Lock,
  RefreshCw,
  Upload,
  X,
} from "lucide-react";
import { ArtworkLightbox } from "@/components/ArtworkLightbox";
import { CountdownTimer } from "@/components/CountdownTimer";
import { EditionComments } from "@/components/EditionComments";
import { ExtensionPollCard } from "@/components/ExtensionPollCard";
import { HallOfFamePodium } from "@/components/HallOfFamePodium";
import { MasonryGallery } from "@/components/MasonryGallery";
import { useSmoothScroll } from "@/components/SmoothScrollProvider";
import { StatusBadge } from "@/components/StatusBadge";
import { SubmissionModal } from "@/components/SubmissionModal";
import { VotingDock } from "@/components/VotingDock";
import { useAuth } from "@/context/AuthContext";
import { useLocale } from "@/context/LocaleContext";
import { api, ApiError, isAdminRole } from "@/lib/api";
import { VOTE_TIERS } from "@/lib/tiers";
import type {
  EditionDetailResponse,
  ExtensionPollSummary,
  TierPoints,
  VoteEntry,
} from "@/types/dti";

interface EditionExperienceProps {
  slug?: string;
}

function votesToMap(votes: VoteEntry[]): Partial<Record<TierPoints, number>> {
  const map: Partial<Record<TierPoints, number>> = {};
  for (const vote of votes) {
    map[vote.tier_points] = vote.submission_id;
  }
  return map;
}

function mapToVotes(map: Partial<Record<TierPoints, number>>): VoteEntry[] {
  const result: VoteEntry[] = [];
  for (const tier of VOTE_TIERS) {
    const submissionId = map[tier.points];
    if (submissionId !== undefined) {
      result.push({ submission_id: submissionId, tier_points: tier.points });
    }
  }
  return result;
}

export function EditionExperience({ slug }: EditionExperienceProps) {
  const { user } = useAuth();
  const { isId, t } = useLocale();
  const { stop: stopSmoothScroll, start: startSmoothScroll } = useSmoothScroll();
  const [data, setData] = useState<EditionDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [selectedTiers, setSelectedTiers] = useState<
    Partial<Record<TierPoints, number>>
  >({});
  const [savedTiers, setSavedTiers] = useState<Partial<Record<TierPoints, number>>>(
    {}
  );
  const [activeTierSlot, setActiveTierSlot] = useState<TierPoints | null>(null);
  const [submittingVotes, setSubmittingVotes] = useState(false);

  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [activeRefIndex, setActiveRefIndex] = useState(0);
  const [referenceLightboxIndex, setReferenceLightboxIndex] = useState<
    number | null
  >(null);

  const fetchEdition = useCallback(async () => {
    try {
      const response = slug
        ? await api.editions.bySlug(slug)
        : await api.editions.active();
      setError(null);
      setData(response);
      const initialMap = votesToMap(response.my_votes ?? []);
      setSelectedTiers(initialMap);
      setSavedTiers(initialMap);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : t(
              "Failed to load DTI edition from server.",
              "Gagal memuat data edisi DTI dari server."
            )
      );
    } finally {
      setLoading(false);
    }
  }, [slug, t]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const response = slug
          ? await api.editions.bySlug(slug)
          : await api.editions.active();
        if (!active) return;
        setError(null);
        setData(response);
        const initialMap = votesToMap(response.my_votes ?? []);
        setSelectedTiers(initialMap);
        setSavedTiers(initialMap);
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof ApiError
            ? err.message
            : t(
                "Failed to load DTI edition from server.",
                "Gagal memuat data edisi DTI dari server."
              )
        );
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [slug, user?.id, t]);

  useEffect(() => {
    if (referenceLightboxIndex === null) return;
    stopSmoothScroll();
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";

    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
      startSmoothScroll();
    };
  }, [referenceLightboxIndex, stopSmoothScroll, startSmoothScroll]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 5000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const hasUnsavedChanges = useMemo(() => {
    return VOTE_TIERS.some(
      (t) => selectedTiers[t.points] !== savedTiers[t.points]
    );
  }, [selectedTiers, savedTiers]);

  const handleAssignTier = (submissionId: number, tier: TierPoints) => {
    setSelectedTiers((prev) => {
      const next: Partial<Record<TierPoints, number>> = { ...prev };

      if (next[tier] === submissionId) {
        delete next[tier];
        return next;
      }

      // Enforce one artwork per ballot: remove this submission from any other tier slot.
      for (const t of VOTE_TIERS) {
        if (next[t.points] === submissionId) {
          delete next[t.points];
        }
      }

      next[tier] = submissionId;
      return next;
    });
    setActiveTierSlot(null);
  };

  const handleClearSlot = (tier: TierPoints) => {
    setSelectedTiers((prev) => {
      const next = { ...prev };
      delete next[tier];
      return next;
    });
  };

  const handleSubmitVotes = async () => {
    if (!data?.edition) return;
    const payload = mapToVotes(selectedTiers);
    if (payload.length === 0) return;

    setSubmittingVotes(true);
    setError(null);

    try {
      const res = await api.votes.sync(data.edition.id, payload);
      const nextMap = votesToMap(res.my_votes);
      setSelectedTiers(nextMap);
      setSavedTiers(nextMap);
      setToast(res.message);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : t("Failed to save votes.", "Gagal menyimpan voting.")
      );
    } finally {
      setSubmittingVotes(false);
    }
  };

  const handleExtensionVoted = (
    updated: ExtensionPollSummary,
    message: string
  ) => {
    setData((prev) =>
      prev && prev.edition
        ? {
            ...prev,
            edition: {
              ...prev.edition,
              extension_poll: updated,
            },
          }
        : prev
    );
    setToast(message);
  };

  const handleInspectSubmissionById = (submissionId: number) => {
    if (!data) return;
    const idx = data.submissions.findIndex((s) => s.id === submissionId);
    if (idx !== -1) {
      setLightboxIndex(idx);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-7xl items-center justify-center px-4">
        <div className="flex items-center gap-3 text-sm text-[#9CA3AF]">
          <Loader2 className="h-5 w-5 animate-spin" />
          {t("Loading INARI DTI exhibition...", "Memuat ruang pamer INARI DTI...")}
        </div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <div className="rounded-2xl border border-red-400/25 bg-[#161922] p-8">
          <p className="text-base font-semibold text-[#F3F4F6]">{error}</p>
          <button
            type="button"
            onClick={() => void fetchEdition()}
            className="mt-4 inline-flex items-center gap-2 rounded-xl border border-white/15 bg-[#0E1015] px-4 py-2 text-sm text-[#F3F4F6] hover:border-white/30"
          >
            <RefreshCw className="h-4 w-4" />
            {t("Try Again", "Coba Lagi")}
          </button>
        </div>
      </div>
    );
  }

  if (!data?.edition) {
    return (
      <div className="cosmos-starfield mx-auto max-w-4xl px-4 py-24 text-center sm:px-6">
        <div className="mx-auto max-w-lg space-y-5">
          <h1 className="text-3xl font-bold tracking-[-0.03em] text-[#F4F7FF] sm:text-4xl">
            {t("No Active Edition Yet", "Belum Ada Edisi Aktif")}
          </h1>
          <p className="text-sm text-[#AEB9D2] sm:text-base">
            {t(
              "Stay tuned for the next edition, or explore past archives and the season standings.",
              "Pantau edisi berikutnya atau lihat arsip dan klasemen musim."
            )}
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              href="/archive"
              className="rounded-[17.5px] border border-white/25 px-6 py-2.5 text-sm font-semibold text-[#F4F7FF] transition-colors hover:border-[#8FB0FF]/60"
            >
              {t("View Archive", "Lihat Archive")}
            </Link>
            <Link
              href="/leaderboard"
              className="rounded-[17.5px] border border-white/25 px-6 py-2.5 text-sm font-semibold text-[#F4F7FF] transition-colors hover:border-[#8FB0FF]/60"
            >
              Leaderboard
            </Link>
            {isAdminRole(user) && (
              <Link
                href="/admin"
                className="rounded-[17.5px] bg-[#F2761B] px-6 py-2.5 text-sm font-semibold text-[#070B18] transition-colors hover:bg-[#ff852d]"
              >
                {t("Create New Edition", "Buat Edisi Baru")}
              </Link>
            )}
          </div>
        </div>
      </div>
    );
  }

  const {
    edition,
    submissions,
    submissions_locked: submissionsLocked = false,
    my_submission: mySubmission,
    standings,
  } = data;
  const isVerifiedUser = Boolean(user && user.is_verified);
  const blacklistLevel = user?.blacklist?.level ?? null;
  const isUploadBlocked =
    blacklistLevel === "upload_blocked" ||
    blacklistLevel === "interaction_blocked" ||
    blacklistLevel === "full_ban";
  const isVotingBlocked =
    blacklistLevel === "interaction_blocked" || blacklistLevel === "full_ban";
  const canVote =
    edition.status === "voting_open" && isVerifiedUser && !isVotingBlocked;

  const referenceImages =
    edition.reference_images && edition.reference_images.length > 0
      ? edition.reference_images
      : edition.reference_image_url
      ? [{ id: 0, url: edition.reference_image_url, sort_order: 0 }]
      : [];
  const safeRefIndex =
    referenceImages.length > 0
      ? Math.min(activeRefIndex, referenceImages.length - 1)
      : 0;
  const activeReference = referenceImages[safeRefIndex] ?? null;

  const activeDeadline =
    edition.status === "submission_open"
      ? {
          iso: edition.submission_deadline,
          label: t("Submission Deadline", "Tenggat Submit"),
        }
      : edition.status === "extension_poll"
      ? {
          iso: edition.poll_deadline,
          label: t("Extension Poll Ends", "Polling Berakhir"),
        }
      : edition.status === "voting_open"
      ? {
          iso: edition.voting_deadline,
          label: t("Voting Ends", "Voting Berakhir"),
        }
      : null;

  return (
    <div
      className={`mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 ${
        canVote ? "pb-36 lg:pb-28" : "pb-16"
      }`}
    >
      {/* Toast / Error Alerts */}
      {toast && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{toast}</span>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="text-xs underline opacity-80 hover:opacity-100"
          >
            {t("Dismiss", "Tutup")}
          </button>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2.5 rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {user?.blacklist && (
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <span className="font-semibold">
              {t(
                `Your account has a blacklist restriction (${user.blacklist.level}):`,
                `Akun kamu terkena pembatasan blacklist (${user.blacklist.level}):`
              )}
            </span>{" "}
            {user.blacklist.level === "comment_blocked"
              ? t(
                  "You cannot post comments on DTI editions.",
                  "Kamu tidak dapat menulis komentar pada edisi DTI."
                )
              : user.blacklist.level === "upload_blocked"
              ? t(
                  "You cannot submit artworks on DTI editions.",
                  "Kamu tidak dapat mengupload karya pada edisi DTI."
                )
              : t(
                  "You cannot submit artworks, vote, or post comments.",
                  "Kamu tidak dapat mengupload karya, melakukan voting, maupun berkomentar."
                )}
            {user.blacklist.reason && (
              <span className="block text-xs text-rose-200/80">
                {t("Reason", "Alasan")}: {user.blacklist.reason}
              </span>
            )}
          </div>
        </div>
      )}

      {user && !user.is_verified && (
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-amber-400/25 bg-amber-500/10 px-4 py-3 text-sm text-amber-200 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              {t("Your email", "Email kamu")} (<strong>{user.email}</strong>){" "}
              {t(
                "is not verified yet. Email verification is required to submit artworks and vote.",
                "belum diverifikasi. Verifikasi email diperlukan untuk submit karya dan voting."
              )}
            </span>
          </div>
          <Link
            href="/verify-email"
            className="shrink-0 rounded-lg border border-amber-300/35 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold hover:bg-amber-500/25"
          >
            {t("Verify Now", "Verifikasi Sekarang")}
          </Link>
        </div>
      )}

      {/* Open Editorial Cosmos Hero */}
      <section className="cosmos-starfield relative overflow-hidden border-b border-white/[0.08] pb-10 pt-2">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-3xl space-y-5">
            <div className="flex flex-wrap items-center gap-3">
              <StatusBadge status={edition.status} />
              <span className="font-mono text-xs text-[#AEB9D2]">
                /{edition.slug} · {edition.visible_submissions_count}{" "}
                {t("Entries", "Karya")}
              </span>
            </div>

            <h1 className="text-3xl font-bold tracking-[-0.03em] text-[#F4F7FF] sm:text-5xl sm:leading-[1.08]">
              {edition.title}
            </h1>

            <p className="fansky-rail pl-4 whitespace-pre-line text-sm leading-relaxed text-[#AEB9D2] sm:text-base">
              {edition.prompt}
            </p>

            {/* Primary Actions */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              {activeDeadline && (
                <CountdownTimer
                  targetIso={activeDeadline.iso}
                  label={activeDeadline.label}
                  onExpired={() => void fetchEdition()}
                />
              )}

              {edition.status === "submission_open" && (
                <>
                  {isVerifiedUser ? (
                    <button
                      type="button"
                      disabled={isUploadBlocked}
                      onClick={() => setShowSubmitModal(true)}
                      className="inline-flex items-center gap-2 rounded-[17.5px] bg-[#F2761B] px-6 py-3 text-sm font-semibold text-[#070B18] transition-colors hover:bg-[#ff852d] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Upload className="h-4 w-4" />
                      {mySubmission
                        ? t("Replace My Entry", "Overwrite Karyaku")
                        : t("Submit Artwork", "Submit Karya")}
                    </button>
                  ) : !user ? (
                    <Link
                      href="/login"
                      className="inline-flex items-center gap-2 rounded-[17.5px] bg-[#F2761B] px-6 py-3 text-sm font-semibold text-[#070B18] transition-colors hover:bg-[#ff852d]"
                    >
                      {t("Sign In to Submit", "Sign In untuk Submit")}
                    </Link>
                  ) : null}
                </>
              )}

              {edition.status === "voting_open" && !user && (
                <Link
                  href="/login"
                  className="inline-flex items-center gap-2 rounded-[17.5px] bg-[#5D87FF] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#7196ff]"
                >
                  {t("Sign In to Vote", "Sign In untuk Voting")}
                </Link>
              )}

              <Link
                href="/"
                className="inline-flex items-center gap-2 rounded-[17.5px] border border-white/25 px-5 py-3 text-sm font-semibold text-[#F4F7FF] transition-colors hover:border-[#8FB0FF]/60 hover:bg-[#5D87FF]/10"
              >
                <Compass className="h-4 w-4 text-[#8FB0FF]" />
                {t("How to Join", "Cara Ikut")}
              </Link>
            </div>
          </div>

          {/* Reference Visuals Gallery (1 or multiple images) */}
          {activeReference && (
            <div className="w-full shrink-0 space-y-2.5 lg:w-80">
              <button
                type="button"
                onClick={() => setReferenceLightboxIndex(safeRefIndex)}
                className="group relative block w-full overflow-hidden rounded-2xl border border-white/12 bg-[#0D1326] text-left shadow-[0_0_50px_rgba(93,135,255,0.12)] transition-colors hover:border-[#8FB0FF]/45"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={activeReference.url}
                  alt={`Reference Visual ${safeRefIndex + 1}`}
                  className="max-h-60 w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
                <div className="flex items-center justify-between border-t border-white/[0.08] px-3.5 py-2.5 text-xs text-[#AEB9D2]">
                  <span className="inline-flex items-center gap-1.5 font-medium text-[#8FB0FF]">
                    <ImageIcon className="h-3.5 w-3.5" />
                    Reference Visual
                    {referenceImages.length > 1 && (
                      <span className="font-mono text-[11px] text-[#AEB9D2]">
                        ({safeRefIndex + 1}/{referenceImages.length})
                      </span>
                    )}
                  </span>
                  <span className="text-[11px] font-semibold text-[#F4F7FF]">
                    Zoom
                  </span>
                </div>
              </button>

              {referenceImages.length > 1 && (
                <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
                  {referenceImages.map((img, idx) => (
                    <button
                      key={`${img.id}-${idx}`}
                      type="button"
                      onClick={() => setActiveRefIndex(idx)}
                      className={`relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border transition-all ${
                        idx === safeRefIndex
                          ? "border-[#8FB0FF] ring-2 ring-[#5D87FF]/40"
                          : "border-white/12 opacity-70 hover:opacity-100"
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={img.url}
                        alt={`Ref ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Own submission strip */}
        {mySubmission && (
          <div className="fansky-rail fansky-rail-warm mt-8 flex flex-col justify-between gap-3 bg-[#0D1326]/75 p-4 sm:flex-row sm:items-center" data-active="true">
            <div className="flex min-w-0 flex-1 items-center gap-3.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={mySubmission.thumbnail_url}
                alt="Your Submission"
                className="h-14 w-14 shrink-0 rounded-xl border border-white/15 object-cover"
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-[#F4F7FF]">
                  <span>{t("Your artwork is in", "Karyamu sudah masuk")}</span>
                  {mySubmission.is_anonymous && (
                    <span className="rounded-full border border-[#8FB0FF]/30 bg-[#5D87FF]/12 px-2.5 py-0.5 text-[10px] font-semibold text-[#8FB0FF]">
                      Anonymous
                    </span>
                  )}
                  {mySubmission.is_hidden && (
                    <span className="rounded-full border border-rose-400/30 bg-rose-500/10 px-2.5 py-0.5 text-[10px] text-rose-200">
                      {t("Hidden by Moderator", "Disembunyikan Moderator")}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 truncate text-xs text-[#AEB9D2]">
                  {mySubmission.caption || t("No caption", "Tanpa caption")}
                </p>
              </div>
            </div>

            {edition.status === "submission_open" &&
              isVerifiedUser &&
              !isUploadBlocked && (
                <button
                  type="button"
                  onClick={() => setShowSubmitModal(true)}
                  className="shrink-0 rounded-[17.5px] border border-white/20 px-4 py-2 text-xs font-semibold text-[#F4F7FF] transition-colors hover:border-[#F2761B]/60 hover:text-[#FFB27A]"
                >
                  {t("Replace / Edit Entry", "Ganti / Edit Karya")}
                </button>
              )}
          </div>
        )}
      </section>

      {/* Extension Poll Banner */}
      {edition.status === "extension_poll" && (
        <ExtensionPollCard
          edition={edition}
          isVerifiedUser={isVerifiedUser && !isVotingBlocked}
          onVoted={handleExtensionVoted}
        />
      )}

      {/* Voting Instructions Banner */}
      {edition.status === "voting_open" && (
        <section className="fansky-rail flex items-start gap-3 bg-[#0D1326]/65 px-5 py-3.5 text-sm text-[#AEB9D2]" data-active="true">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#8FB0FF]" />
          <span>
            <strong className="text-[#F4F7FF]">
              {t("Tiered Voting:", "Tiered Voting:")}
            </strong>{" "}
            {t(
              "Pick 1–5 favorite artworks (Netherite 5pt → Copper 1pt) via the bottom dock or lightbox.",
              "Pilih 1–5 karya favorit (Netherite 5pt → Copper 1pt) lewat dock di bawah atau lightbox."
            )}
          </span>
        </section>
      )}

      {/* Completed Hall of Fame Podium */}
      {edition.status === "completed" && standings && (
        <HallOfFamePodium
          standings={standings}
          onInspectSubmission={handleInspectSubmissionById}
        />
      )}

      {/* Masonry Gallery (or Locked state until submission_deadline passes for non-admins) */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-lg font-bold text-[#F3F4F6]">
              {edition.status === "completed"
                ? t("Gallery Showcase", "Galeri Karya")
                : t("Submitted Artworks", "Karya Terkumpul")}
              <span className="ml-2 font-mono text-sm font-normal text-[#9CA3AF]">
                ({edition.visible_submissions_count})
              </span>
            </h2>
            {!submissionsLocked &&
              edition.status === "submission_open" &&
              isAdminRole(user) && (
                <span className="rounded-full border border-purple-400/35 bg-purple-500/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-purple-200">
                  {t(
                    "Admin Preview · Hidden from Members",
                    "Admin Preview · Tersembunyi bagi Member"
                  )}
                </span>
              )}
          </div>
          {!submissionsLocked && (
            <span className="font-mono text-xs text-[#9CA3AF]">
              {t(
                "Aspect-ratio preserved · Click for lossless viewer",
                "Rasio asli terjaga · Klik untuk viewer lossless"
              )}
            </span>
          )}
        </div>

        {submissionsLocked ? (
          <div className="fansky-rail bg-[#0D1326]/55 px-6 py-14 text-center">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl border border-[#8FB0FF]/25 bg-[#5D87FF]/12 text-[#8FB0FF]">
              <Lock className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-bold text-[#F4F7FF]">
              {t(
                "Gallery Locked Until Submission Deadline",
                "Galeri Terkunci Hingga Tenggat Submit"
              )}
            </h3>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-[#AEB9D2]">
              {edition.visible_submissions_count}{" "}
              {t("entries submitted · unlocks on", "karya masuk · terbuka pada")}{" "}
              <span className="font-mono text-[#F4F7FF]">
                {new Date(edition.submission_deadline).toLocaleString(
                  isId ? "id-ID" : "en-US"
                )}
              </span>
              .
            </p>
          </div>
        ) : (
          <MasonryGallery
            submissions={submissions}
            editionStatus={edition.status}
            canVote={canVote}
            selectedTiers={selectedTiers}
            activeTierSlot={activeTierSlot}
            onOpenLightbox={(index) => setLightboxIndex(index)}
            onAssignTier={handleAssignTier}
          />
        )}
      </section>

      {/* Edition Discussion Comments (Active & Archived) */}
      <EditionComments editionId={edition.id} />

      {/* Sticky Bottom Voting Dock */}
      {canVote && (
        <VotingDock
          submissions={submissions}
          selectedTiers={selectedTiers}
          activeTierSlot={activeTierSlot}
          submitting={submittingVotes}
          hasUnsavedChanges={hasUnsavedChanges}
          onSelectSlot={setActiveTierSlot}
          onClearSlot={handleClearSlot}
          onSubmitVotes={() => void handleSubmitVotes()}
        />
      )}

      {/* Lossless Lightbox */}
      <ArtworkLightbox
        submissions={submissions}
        currentIndex={lightboxIndex}
        editionStatus={edition.status}
        canVote={canVote}
        selectedTiers={selectedTiers}
        onClose={() => setLightboxIndex(null)}
        onNavigate={(nextIdx) => setLightboxIndex(nextIdx)}
        onAssignTier={handleAssignTier}
      />

      {/* Submission Upload / Overwrite Modal */}
      {showSubmitModal && (
        <SubmissionModal
          editionId={edition.id}
          editionTitle={edition.title}
          existingSubmission={mySubmission}
          onClose={() => setShowSubmitModal(false)}
          onSubmitted={async (msg) => {
            setToast(msg);
            await fetchEdition();
          }}
        />
      )}

      {/* Multi-Reference Image Zoom Modal */}
      {referenceLightboxIndex !== null &&
        referenceImages[referenceLightboxIndex] && (
          <div
            data-lenis-prevent
            onClick={() => setReferenceLightboxIndex(null)}
            className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#070B18]/92 p-4 backdrop-blur-md"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative flex max-h-[90vh] max-w-[92vw] flex-col items-center gap-3"
            >
              <button
                type="button"
                onClick={() => setReferenceLightboxIndex(null)}
                aria-label={t("Close Reference Viewer", "Tutup Reference Viewer")}
                className="absolute -right-2 -top-2 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-[#080A12]/90 text-[#F4F7FF] hover:border-[#8FB0FF]/50"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="relative flex items-center justify-center">
                {referenceImages.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setReferenceLightboxIndex(
                        (referenceLightboxIndex - 1 + referenceImages.length) %
                          referenceImages.length
                      )
                    }
                    aria-label={t("Previous reference", "Reference sebelumnya")}
                    className="mr-2 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 bg-[#080A12]/90 text-[#F4F7FF] hover:border-[#8FB0FF]/60"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                )}

                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={referenceImages[referenceLightboxIndex].url}
                  alt={`Reference Visual ${referenceLightboxIndex + 1}`}
                  className="max-h-[80vh] max-w-[78vw] rounded-2xl border border-white/12 object-contain"
                />

                {referenceImages.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setReferenceLightboxIndex(
                        (referenceLightboxIndex + 1) % referenceImages.length
                      )
                    }
                    aria-label={t("Next reference", "Reference berikutnya")}
                    className="ml-2 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 bg-[#080A12]/90 text-[#F4F7FF] hover:border-[#8FB0FF]/60"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                )}
              </div>

              {referenceImages.length > 1 && (
                <div className="font-mono text-xs text-[#AEB9D2]">
                  Reference {referenceLightboxIndex + 1} /{" "}
                  {referenceImages.length}
                </div>
              )}
            </div>
          </div>
        )}
    </div>
  );
}
