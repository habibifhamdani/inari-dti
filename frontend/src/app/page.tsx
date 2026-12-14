"use client";

import Link from "next/link";
import type { CSSProperties } from "react";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ChevronDown,
  Crown,
  EyeOff,
  Flame,
  Layers,
  Lock,
  Sparkles,
  Trophy,
  Vote,
} from "lucide-react";
import { useSmoothScroll } from "@/components/SmoothScrollProvider";
import { useLocale } from "@/context/LocaleContext";

interface CassiopeiaStar {
  id: number;
  starName: string;
  shortLabel: { en: string; id: string };
  title: { en: string; id: string };
  subtitle: { en: string; id: string };
  description: { en: string; id: string };
  x: number;
  y: number;
  beaconX: number;
  beaconY: number;
  align: "left" | "right";
  isNorthStar?: boolean;
  icon: "sparkles" | "lock" | "vote" | "trophy" | "flame";
}

const CASSIOPEIA_STARS: CassiopeiaStar[] = [
  {
    id: 0,
    starName: "Caph",
    shortLabel: { en: "Brief & Ref", id: "Brief & Ref" },
    title: {
      en: "Monthly Prompt & References",
      id: "Tema & Referensi Bulanan",
    },
    subtitle: { en: "01 · Kickoff", id: "01 · Pembukaan" },
    description: {
      en: "One themed brief, curated reference visuals, and an automatic countdown for each edition.",
      id: "Satu prompt tematik, visual referensi, dan countdown otomatis untuk tiap edisi.",
    },
    x: 18,
    y: 20,
    beaconX: 14,
    beaconY: 75,
    align: "left",
    icon: "sparkles",
  },
  {
    id: 1,
    starName: "Schedar",
    shortLabel: { en: "Blind Vault", id: "Blind Vault" },
    title: {
      en: "Lossless Blind Submission Vault",
      id: "Brankas Upload Lossless",
    },
    subtitle: { en: "02 · Submission", id: "02 · Pengumpulan" },
    description: {
      en: "Upload full-resolution PNG/JPG/WEBP. Entries stay locked until deadline with optional anonymity.",
      id: "Unggah PNG/JPG/WEBP resolusi asli. Galeri dikunci hingga tenggat & mendukung mode anonim.",
    },
    x: 33,
    y: 40,
    beaconX: 86,
    beaconY: 75,
    align: "right",
    icon: "lock",
  },
  {
    id: 2,
    starName: "Gamma Cas",
    shortLabel: { en: "Poll & Vote", id: "Poll & Vote" },
    title: {
      en: "Extension Poll & 5-Tier Voting",
      id: "Extension Poll & 5-Tier Vote",
    },
    subtitle: { en: "03 · Voting", id: "03 · Penilaian" },
    description: {
      en: "Auto +3 day poll if fewer than 5 entries. Assign 1–5 priority tiers from Netherite (5pt) to Copper (1pt).",
      id: "Poling +3 hari otomatis jika < 5 karya. Beri 1–5 tier dari Netherite (5pt) sampai Copper (1pt).",
    },
    x: 49,
    y: 37,
    beaconX: 14,
    beaconY: 75,
    align: "left",
    icon: "vote",
  },
  {
    id: 3,
    starName: "Ruchbah",
    shortLabel: { en: "Hall of Fame", id: "Hall of Fame" },
    title: {
      en: "Winners Reveal & Lossless ZIP",
      id: "Reveal Pemenang & Arsip ZIP",
    },
    subtitle: { en: "04 · Showcase", id: "04 · Penobatan" },
    description: {
      en: "Anonymous artists are revealed once voting closes. Top 3 & Ranks 4–6 shine with full-res ZIP archives.",
      id: "Identitas artist terbuka saat voting usai. Top 3 & Rank 4–6 tampil bersama arsip ZIP resolusi penuh.",
    },
    x: 62,
    y: 55,
    beaconX: 86,
    beaconY: 75,
    align: "right",
    icon: "trophy",
  },
  {
    id: 4,
    starName: "Segin",
    shortLabel: { en: "Leaderboard", id: "Leaderboard" },
    title: {
      en: "Season Leaderboard Points",
      id: "Poin Season Leaderboard",
    },
    subtitle: { en: "05 · Season Standings", id: "05 · Klasemen Musim" },
    description: {
      en: "Fair cross-edition placement points: 10 · 7 · 5 · 3 · 1 tallied automatically by half-year season.",
      id: "Placement points adil lintas edisi: 10 · 7 · 5 · 3 · 1 diakumulasi otomatis per semester.",
    },
    x: 82,
    y: 35,
    beaconX: 14,
    beaconY: 75,
    align: "left",
    isNorthStar: true,
    icon: "flame",
  },
];

const STORY_START = 0.13;
const STORY_END = 0.8;
const SLICE_LEN = (STORY_END - STORY_START) / CASSIOPEIA_STARS.length;

function clamp(v: number, min = 0, max = 1): number {
  return Math.min(max, Math.max(min, v));
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - clamp(t), 3);
}

function easeInOutCubic(t: number): number {
  const x = clamp(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function quadBezier(p0: number, p1: number, p2: number, t: number): number {
  const inv = 1 - t;
  return inv * inv * p0 + 2 * inv * t * p1 + t * t * p2;
}

function renderStarIcon(icon: CassiopeiaStar["icon"], warm?: boolean) {
  const cls = `h-4 w-4 ${warm ? "text-[#FFB27A]" : "text-[#8FB0FF]"}`;
  switch (icon) {
    case "sparkles":
      return <Sparkles className={cls} />;
    case "lock":
      return <Lock className={cls} />;
    case "vote":
      return <Vote className={cls} />;
    case "trophy":
      return <Trophy className={cls} />;
    case "flame":
      return <Flame className={cls} />;
  }
}

export default function HomePage() {
  const { scrollTo } = useSmoothScroll();
  const { locale, t } = useLocale();
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [progress, setProgress] = useState(0);
  const [dockSelectedIdx, setDockSelectedIdx] = useState(4);

  useEffect(() => {
    let rafId = 0;
    let lastProgress = -1;
    let lastCommitTime = 0;
    let trackTop = 0;
    let scrollable = 1;

    // Cap scroll-driven React updates to ~60fps (16ms) so 120Hz/144Hz mobile
    // screens never burn CPU/GPU re-rendering the entire tour 120+ times/sec.
    const MIN_FRAME_MS = 1000 / 60;

    const measure = () => {
      const track = trackRef.current;
      if (!track) return;
      const rect = track.getBoundingClientRect();
      trackTop = window.scrollY + rect.top;
      scrollable = Math.max(1, track.offsetHeight - window.innerHeight);
    };

    const computeAndCommit = (now: number) => {
      rafId = 0;
      const nextProgress = clamp((window.scrollY - trackTop) / scrollable);
      if (Math.abs(nextProgress - lastProgress) <= 0.0004) return;

      if (now - lastCommitTime < MIN_FRAME_MS) {
        // Defer one frame until the 60fps window elapses so the final resting scroll position always settles.
        rafId = requestAnimationFrame(computeAndCommit);
        return;
      }

      lastCommitTime = now;
      lastProgress = nextProgress;
      setProgress(nextProgress);
    };

    const scheduleUpdate = () => {
      if (rafId !== 0) return;
      rafId = requestAnimationFrame(computeAndCommit);
    };

    const onResize = () => {
      measure();
      scheduleUpdate();
    };

    measure();
    scheduleUpdate();

    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined" && trackRef.current) {
      resizeObserver = new ResizeObserver(onResize);
      resizeObserver.observe(trackRef.current);
    }

    return () => {
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", onResize);
      resizeObserver?.disconnect();
      if (rafId !== 0) cancelAnimationFrame(rafId);
    };
  }, []);

  const scrollToTrackFraction = (fraction: number) => {
    const track = trackRef.current;
    if (!track) return;
    const trackTop = window.scrollY + track.getBoundingClientRect().top;
    const scrollable = Math.max(1, track.offsetHeight - window.innerHeight);
    const targetY = trackTop + scrollable * fraction;
    scrollTo(targetY, { duration: 1.35 });
  };

  const scrollToCapabilities = () => {
    const target = document.getElementById("capabilities");
    if (!target) return;
    scrollTo(target, { offset: -68, duration: 1.2 });
  };

  const heroT = clamp(progress / 0.12);
  const heroOpacity = 1 - easeOutCubic(heroT);
  const heroLift = -heroT * 110;

  const constellationOpacity = easeOutCubic(clamp((progress - 0.08) / 0.09));

  const dockT = easeInOutCubic(clamp((progress - 0.81) / 0.12));
  const isDocked = dockT > 0.55;

  const warmNebulaOpacity = easeOutCubic(clamp((progress - 0.62) / 0.22));
  const coolNebulaOpacity = 1 - warmNebulaOpacity * 0.36;

  const starMetrics = CASSIOPEIA_STARS.map((star, i) => {
    const sliceStart = STORY_START + i * SLICE_LEN;
    const u = (progress - sliceStart) / SLICE_LEN;

    const enterT = easeOutCubic(clamp(u / 0.24));
    const driftT = clamp((u - 0.24) / 0.44);
    const exitT = easeInOutCubic(clamp((u - 0.68) / 0.24));

    const calloutOpacity =
      u < 0 || u > 1 ? 0 : enterT * (1 - exitT) * (1 - dockT);
    const calloutY = (1 - enterT) * 34 - driftT * 14 - exitT * 30;

    const flightT = easeInOutCubic(clamp((u - 0.62) / 0.36));
    const isFlying = u >= 0.62 && u <= 1.0 && dockT < 0.2;

    const midX = (star.beaconX + star.x) / 2;
    const midY = Math.min(star.beaconY, star.y) - 8;
    const flyX = quadBezier(star.beaconX, midX, star.x, flightT);
    const flyY = quadBezier(star.beaconY, midY, star.y, flightT);

    const trailT = easeInOutCubic(clamp((u - 0.62) / 0.36 - 0.08));
    const trailX = quadBezier(star.beaconX, midX, star.x, trailT);
    const trailY = quadBezier(star.beaconY, midY, star.y, trailT);

    const arrivalIgnite = easeOutCubic(clamp((u - 0.9) / 0.14));
    const storyFocus =
      u >= 0 && u <= 1 ? enterT * (1 - exitT) * (1 - dockT) : 0;
    const arrivalFlare =
      u >= 0.92 && u <= 1.16
        ? Math.sin(clamp((u - 0.92) / 0.24) * Math.PI)
        : 0;

    const dockFocus = dockT * (dockSelectedIdx === i ? 1 : 0);

    const litLevel = clamp(Math.max(arrivalIgnite, dockT));
    const highlightLevel = clamp(
      Math.max(storyFocus * 0.75, arrivalFlare, dockFocus)
    );

    return {
      u,
      calloutOpacity,
      calloutY,
      flightT,
      isFlying,
      flyX,
      flyY,
      trailX,
      trailY,
      litLevel,
      highlightLevel,
      arrivalFlare,
    };
  });

  const hallOfFameStart = STORY_START + 3 * SLICE_LEN;
  const cassiopeiaArtRaw = clamp(
    (progress - hallOfFameStart) / (0.93 - hallOfFameStart)
  );
  const cassiopeiaArtBlend =
    cassiopeiaArtRaw * cassiopeiaArtRaw * (3 - 2 * cassiopeiaArtRaw);

  const getEdgeDraw = (edgeIdx: number): number => {
    if (dockT > 0.02) {
      return clamp(Math.max(dockT, starMetrics[edgeIdx + 1]?.litLevel ?? 0));
    }
    const nextSliceStart = STORY_START + (edgeIdx + 1) * SLICE_LEN;
    const nextU = (progress - nextSliceStart) / SLICE_LEN;
    return easeOutCubic(clamp((nextU - 0.92) / 0.16));
  };

  const storyRaw = clamp((progress - STORY_START) / (STORY_END - STORY_START));
  const counterIdx = Math.min(
    CASSIOPEIA_STARS.length - 1,
    Math.floor(storyRaw * (CASSIOPEIA_STARS.length - 0.001))
  );

  const handleStarClick = (idx: number) => {
    if (isDocked) {
      setDockSelectedIdx(idx);
      return;
    }
    const targetFraction = STORY_START + (idx + 0.42) * SLICE_LEN;
    scrollToTrackFraction(targetFraction);
  };

  return (
    <div className="bg-[#070B18] text-[#F4F7FF]">
      {/* UNIFIED STICKY COSMIC STORYTELLING TRACK */}
      <div ref={trackRef} className="relative h-[560vh] w-full bg-[#070B18]">
        <div className="tour-stage-contain sticky top-[106px] h-[calc(100vh-106px)] w-full overflow-hidden md:top-[68px] md:h-[calc(100vh-68px)]">
          {/* Parallax starfields */}
          <div
            aria-hidden="true"
            className="cosmos-starfield pointer-events-none absolute -inset-y-28 -inset-x-10 will-change-transform"
            style={{
              transform: `translate3d(${-progress * 18}px, ${-progress * 96}px, 0)`,
            }}
          />
          <div
            aria-hidden="true"
            className="cosmos-twinkle pointer-events-none absolute -inset-y-28 -inset-x-10"
          />

          {/* Continuous Cool & Warm Nebula Crossfade (opacity-only, zero transform repaint) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              opacity: coolNebulaOpacity,
              background:
                "radial-gradient(ellipse 60% 50% at 48% 34%, rgba(93,135,255,0.18), transparent 68%), radial-gradient(ellipse 46% 42% at 18% 68%, rgba(73,190,255,0.09), transparent 70%)",
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              opacity: warmNebulaOpacity,
              background:
                "radial-gradient(ellipse 52% 48% at 74% 38%, rgba(242,118,27,0.17), transparent 66%), radial-gradient(ellipse 46% 42% at 24% 44%, rgba(93,135,255,0.12), transparent 72%)",
            }}
          />

          {/* STAGE 0: HERO (Pure editorial typography, zero pill clutter) */}
          <div
            className="absolute inset-0 z-20 flex flex-col items-center justify-center px-4 text-center sm:px-6"
            style={{
              opacity: heroOpacity,
              transform: `translate3d(0, ${heroLift}px, 0) scale(${1 - heroT * 0.03})`,
              pointerEvents: heroOpacity < 0.06 ? "none" : "auto",
            }}
          >
            <div className="mx-auto max-w-2xl space-y-5">
              <h1 className="text-4xl font-bold tracking-[-0.03em] text-[#F4F7FF] sm:text-[58px] sm:leading-[1.08]">
                {t("Draw here.", "Berkarya.")}{" "}
                <span className="bg-gradient-to-r from-[#8FB0FF] via-[#F4F7FF] to-[#FFB27A] bg-clip-text text-transparent">
                  {t("Claim the DTI podium.", "Raih podium DTI.")}
                </span>
              </h1>

              <p className="mx-auto max-w-lg text-base leading-relaxed text-[#AEB9D2] sm:text-lg">
                {t(
                  "Monthly prompts, blind tiered voting, and season standings for UKM Inari's Illustration Division.",
                  "Tema rutin, blind voting, dan leaderboard Divisi Gambar Inari."
                )}
              </p>

              <p className="text-sm font-medium text-[#F4F7FF]/85">
                {t(
                  "Original resolution preserved without compression.",
                  "Resolusi asli tanpa kompresi."
                )}
              </p>

              <div className="flex flex-wrap items-center justify-center gap-3.5 pt-2">
                <button
                  type="button"
                  onClick={() =>
                    scrollToTrackFraction(STORY_START + 0.35 * SLICE_LEN)
                  }
                  className="rounded-[17.5px] bg-[#F4F7FF] px-7 py-3 text-sm font-semibold text-[#070B18] transition-colors hover:bg-white"
                >
                  {t("Take the tour", "Mulai tur")}
                </button>
                <Link
                  href="/active"
                  className="rounded-[17.5px] border border-white/35 px-7 py-3 text-sm font-semibold text-[#F4F7FF] transition-colors hover:border-[#8FB0FF]/70 hover:bg-[#5D87FF]/10"
                >
                  {t("Active Edition", "Edisi Aktif")}
                </Link>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                scrollToTrackFraction(STORY_START + 0.35 * SLICE_LEN)
              }
              className="mt-14 inline-flex flex-col items-center gap-1.5 text-xs font-medium text-[#AEB9D2] transition-colors hover:text-[#F4F7FF]"
            >
              <span>{t("Explore how DTI works", "Lihat alur DTI")}</span>
              <ChevronDown className="h-4 w-4 animate-bounce text-[#8FB0FF]" />
            </button>
          </div>

          {/* STAGES 1–6: CASSIOPEIA + FLIGHT + DOCK */}
          <div
            className="relative z-10 mx-auto h-full w-full max-w-6xl px-4 sm:px-8"
            style={{
              opacity: constellationOpacity,
              pointerEvents: constellationOpacity < 0.08 ? "none" : "auto",
            }}
          >
            <div className="pointer-events-none absolute inset-x-4 top-5 z-30 flex items-center justify-between text-[11px] font-medium text-[#AEB9D2]/80 sm:inset-x-8">
              <span className="inline-flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-[#8FB0FF]" />
                Cassiopeia
              </span>
              <span className="font-mono">
                {isDocked
                  ? t("Click a star", "Klik bintang")
                  : `${counterIdx + 1} / ${CASSIOPEIA_STARS.length}`}
              </span>
            </div>

            <div
              className="tour-sky-layer absolute inset-0"
              style={{ "--dock-t": dockT } as CSSProperties}
            >
              {/* Cassiopeia Constellation Art Overlay (Johan Meuris / Stellarium, Free Art License) */}
              {cassiopeiaArtBlend > 0.004 && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute left-[49%] top-[44%] h-[72%] max-h-[580px] max-w-[78%] aspect-square select-none will-change-transform"
                  style={{
                    opacity: cassiopeiaArtBlend * 0.34,
                    transform: `translate3d(-50%, -50%, 0) rotate(-8deg) scale(${
                      0.95 + cassiopeiaArtBlend * 0.05
                    })`,
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/cassiopeia-art.webp"
                    alt=""
                    draggable={false}
                    className="h-full w-full object-contain"
                  />
                </div>
              )}

              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
                aria-hidden="true"
              >
                {CASSIOPEIA_STARS.slice(0, -1).map((star, idx) => {
                  const next = CASSIOPEIA_STARS[idx + 1];
                  return (
                    <line
                      key={`dash-${star.id}`}
                      x1={star.x}
                      y1={star.y}
                      x2={next.x}
                      y2={next.y}
                      stroke="#9EB4FF"
                      strokeOpacity="0.24"
                      strokeWidth="0.24"
                      vectorEffect="non-scaling-stroke"
                      strokeDasharray="4 6"
                    />
                  );
                })}

                {CASSIOPEIA_STARS.slice(0, -1).map((star, idx) => {
                  const next = CASSIOPEIA_STARS[idx + 1];
                  const draw = getEdgeDraw(idx);
                  if (draw <= 0.005) return null;

                  return (
                    <line
                      key={`lit-${star.id}`}
                      x1={star.x}
                      y1={star.y}
                      x2={next.x}
                      y2={next.y}
                      pathLength={1}
                      strokeDasharray={1}
                      strokeDashoffset={1 - draw}
                      stroke={next.isNorthStar ? "#FFD2AD" : "#DCE7FF"}
                      strokeWidth="1.5"
                      vectorEffect="non-scaling-stroke"
                      strokeLinecap="round"
                    />
                  );
                })}

                {CASSIOPEIA_STARS.map((star, idx) => {
                  const m = starMetrics[idx];
                  if (!m.isFlying || m.flightT < 0.03) return null;

                  return (
                    <line
                      key={`trail-${star.id}`}
                      x1={m.trailX}
                      y1={m.trailY}
                      x2={m.flyX}
                      y2={m.flyY}
                      stroke={star.isNorthStar ? "#FFB27A" : "#A9C4FF"}
                      strokeOpacity={0.75 * (1 - m.flightT * 0.35)}
                      strokeWidth="2"
                      vectorEffect="non-scaling-stroke"
                      strokeLinecap="round"
                    />
                  );
                })}
              </svg>

              {CASSIOPEIA_STARS.map((star, idx) => {
                const m = starMetrics[idx];
                const warm = Boolean(star.isNorthStar);
                const bloomScale =
                  0.45 + m.litLevel * 0.48 + m.highlightLevel * 0.38;
                const bloomOpacity =
                  0.25 + m.litLevel * 0.55 + m.highlightLevel * 0.2;
                const coreScale =
                  0.72 + m.litLevel * 0.28 + m.highlightLevel * 0.28;

                return (
                  <button
                    key={star.id}
                    type="button"
                    onClick={() => handleStarClick(idx)}
                    style={{ left: `${star.x}%`, top: `${star.y}%` }}
                    aria-label={`${star.starName}: ${star.title[locale]}`}
                    className="group absolute -translate-x-1/2 -translate-y-1/2 p-4 focus:outline-none"
                  >
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute left-1/2 top-1/2 h-16 w-16 -translate-x-1/2 -translate-y-1/2"
                    >
                      <span
                        className="block h-full w-full rounded-full"
                        style={{
                          opacity: bloomOpacity,
                          transform: `scale(${bloomScale})`,
                          background: warm
                            ? "radial-gradient(circle, rgba(255,216,178,0.95) 0%, rgba(242,118,27,0.52) 34%, transparent 72%)"
                            : "radial-gradient(circle, rgba(244,247,255,0.95) 0%, rgba(93,135,255,0.55) 36%, transparent 74%)",
                        }}
                      />
                    </span>

                    {m.arrivalFlare > 0.01 && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute left-1/2 top-1/2 h-14 w-14 -translate-x-1/2 -translate-y-1/2 rounded-full border"
                        style={{
                          opacity: m.arrivalFlare * 0.85,
                          transform: `scale(${0.6 + (1 - m.arrivalFlare) * 1.4})`,
                          borderColor: warm ? "#FFB27A" : "#8FB0FF",
                        }}
                      />
                    )}

                    <span
                      className="relative block h-3 w-3"
                      style={{ transform: `scale(${coreScale})` }}
                    >
                      <span
                        aria-hidden="true"
                        className="cosmos-star-pulse pointer-events-none absolute -inset-1.5 rounded-full"
                        style={{
                          opacity: m.highlightLevel * 0.75,
                          background: warm
                            ? "radial-gradient(circle, rgba(255,178,122,0.85) 0%, transparent 70%)"
                            : "radial-gradient(circle, rgba(143,176,255,0.85) 0%, transparent 70%)",
                        }}
                      />
                      <span
                        className="relative block h-full w-full rounded-full"
                        style={{
                          backgroundColor: warm
                            ? m.litLevel > 0.3 || m.highlightLevel > 0.3
                              ? "#FFF4E8"
                              : "rgba(255,178,122,0.5)"
                            : m.litLevel > 0.3 || m.highlightLevel > 0.3
                            ? "#FFFFFF"
                            : "rgba(158,180,255,0.45)",
                          boxShadow: warm
                            ? "0 0 14px rgba(242,118,27,0.75)"
                            : "0 0 14px rgba(143,176,255,0.7)",
                        }}
                      />
                    </span>

                    <span
                      className={`pointer-events-none absolute left-1/2 -translate-x-1/2 whitespace-nowrap text-[11px] font-semibold tracking-wide ${
                        idx === 3 ? "top-8" : "-top-2"
                      }`}
                      style={{
                        color: warm
                          ? "#FFB27A"
                          : m.highlightLevel > 0.45
                          ? "#8FB0FF"
                          : "#F4F7FF",
                        opacity:
                          0.38 + m.litLevel * 0.48 + m.highlightLevel * 0.14,
                      }}
                    >
                      {star.shortLabel[locale]}
                    </span>
                  </button>
                );
              })}

              {CASSIOPEIA_STARS.map((star, idx) => {
                const m = starMetrics[idx];
                if (!m.isFlying) return null;
                const warm = Boolean(star.isNorthStar);
                const orbOpacity = Math.sin(
                  clamp(m.flightT) * Math.PI * 0.92 + 0.08
                );

                return (
                  <div
                    key={`orb-${star.id}`}
                    aria-hidden="true"
                    className="pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-1/2"
                    style={{
                      left: `${m.flyX}%`,
                      top: `${m.flyY}%`,
                      opacity: orbOpacity,
                    }}
                  >
                    <span
                      className="block h-10 w-10 rounded-full"
                      style={{
                        background: warm
                          ? "radial-gradient(circle, #FFF4E8 0%, rgba(242,118,27,0.85) 30%, transparent 72%)"
                          : "radial-gradient(circle, #FFFFFF 0%, rgba(143,176,255,0.85) 32%, transparent 72%)",
                      }}
                    />
                  </div>
                );
              })}
            </div>

            {/* STAGES 1–5 FLOATING CALLOUTS */}
            {CASSIOPEIA_STARS.map((star, idx) => {
              const m = starMetrics[idx];
              if (m.calloutOpacity <= 0.005) return null;
              const warm = Boolean(star.isNorthStar);
              const beaconVisible = !m.isFlying;

              return (
                <div
                  key={`callout-${star.id}`}
                  className="pointer-events-none absolute inset-x-4 bottom-8 z-20 sm:inset-x-8 sm:bottom-14"
                  style={{
                    opacity: m.calloutOpacity,
                    transform: `translate3d(0, ${m.calloutY}px, 0)`,
                  }}
                >
                  <div
                    className={`flex items-start gap-4 ${
                      star.align === "right"
                        ? "md:ml-auto md:max-w-md md:flex-row-reverse md:text-right"
                        : "md:mr-auto md:max-w-md"
                    }`}
                  >
                    <div
                      className="mt-2.5 hidden shrink-0 items-center md:flex"
                      style={{ opacity: beaconVisible ? 1 : 0 }}
                    >
                      <span
                        className={`h-3 w-3 rounded-full ${
                          warm
                            ? "bg-[#FFF4E8] shadow-[0_0_16px_#F2761B]"
                            : "bg-white shadow-[0_0_16px_#8FB0FF]"
                        }`}
                      />
                      <span
                        className={`h-px w-10 ${
                          warm
                            ? "bg-gradient-to-r from-[#F2761B]/80 to-transparent"
                            : "bg-gradient-to-r from-[#8FB0FF]/80 to-transparent"
                        }`}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <div
                        className={`inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider ${
                          warm ? "text-[#FFB27A]" : "text-[#8FB0FF]"
                        }`}
                      >
                        {renderStarIcon(star.icon, warm)}
                        <span>{star.subtitle[locale]}</span>
                      </div>
                      <h2 className="text-2xl font-bold tracking-[-0.025em] text-[#F4F7FF] sm:text-3xl">
                        {star.title[locale]}
                      </h2>
                      <p className="text-sm leading-relaxed text-[#AEB9D2] sm:text-base">
                        {star.description[locale]}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}

            {/* STAGE 6: DOCKED EXPLORER PANEL */}
            {dockT > 0.01 && (
              <div
                data-lenis-prevent
                className="no-scrollbar absolute inset-x-4 bottom-3 top-[38%] z-20 overflow-y-auto pt-2 lg:inset-y-0 lg:left-auto lg:right-8 lg:top-0 lg:flex lg:w-[42%] lg:flex-col lg:justify-center lg:overflow-visible lg:pt-0"
                style={{
                  opacity: dockT,
                  transform: `translate3d(${(1 - dockT) * 32}px, 0, 0)`,
                  pointerEvents: dockT < 0.35 ? "none" : "auto",
                }}
              >
                <div className="mb-2.5 flex items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-wider text-[#8FB0FF] sm:mb-3 sm:text-xs">
                  <span>{t("DTI Flow", "Alur DTI")}</span>
                  <button
                    type="button"
                    onClick={scrollToCapabilities}
                    className="inline-flex shrink-0 items-center gap-1 font-medium normal-case text-[#AEB9D2] hover:text-[#F4F7FF]"
                  >
                    {t("Quick rules", "Aturan ringkas")}
                    <ChevronDown className="h-3.5 w-3.5 text-[#8FB0FF]" />
                  </button>
                </div>

                <ul className="space-y-1.5 sm:space-y-2">
                  {CASSIOPEIA_STARS.map((star, idx) => {
                    const active = dockSelectedIdx === idx;
                    return (
                      <li key={star.id}>
                        <button
                          type="button"
                          onClick={() => setDockSelectedIdx(idx)}
                          data-active={active}
                          className={`fansky-rail w-full px-3.5 py-2 text-left transition-colors sm:px-4 sm:py-3 ${
                            star.isNorthStar ? "fansky-rail-warm" : ""
                          } ${
                            active
                              ? "bg-[#0D1326]/85"
                              : "bg-[#070B18]/45 hover:bg-white/[0.03] lg:bg-transparent"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex min-w-0 items-center gap-2">
                              {renderStarIcon(star.icon, star.isNorthStar)}
                              <span
                                className={`truncate text-xs font-bold sm:text-sm ${
                                  star.isNorthStar && active
                                    ? "text-[#FFB27A]"
                                    : active
                                    ? "text-[#F4F7FF]"
                                    : "text-[#AEB9D2]"
                                }`}
                              >
                                {star.title[locale]}
                              </span>
                            </span>
                            <span className="shrink-0 font-mono text-[10px] text-[#AEB9D2]/60">
                              {star.starName}
                            </span>
                          </div>
                          {active && (
                            <p className="mt-1 pl-6 text-[11px] leading-relaxed text-[#AEB9D2] sm:mt-1.5 sm:text-xs">
                              {star.description[locale]}
                            </p>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>

                <div className="mt-3.5 flex flex-wrap items-center gap-2.5 pb-1 pl-3 sm:mt-5 sm:gap-3 sm:pl-4">
                  <Link
                    href="/active"
                    className="inline-flex items-center gap-1.5 rounded-[17.5px] bg-[#F2761B] px-4 py-2 text-xs font-semibold text-[#070B18] transition-colors hover:bg-[#ff852d] sm:px-5"
                  >
                    {t("Active Edition", "Edisi Aktif")}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <Link
                    href="/leaderboard"
                    className="inline-flex items-center gap-1.5 rounded-[17.5px] border border-white/25 px-4 py-2 text-xs font-semibold text-[#F4F7FF] hover:border-[#8FB0FF]/60 sm:px-5"
                  >
                    Leaderboard
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* SECTION 2: CRISP 3-COLUMN RULES */}
      <section
        id="capabilities"
        className="section-lazy-paint mx-auto max-w-7xl border-t border-white/[0.08] px-4 py-24 sm:px-8"
      >
        <div className="max-w-xl space-y-2.5">
          <h2 className="text-3xl font-bold tracking-[-0.025em] text-[#F4F7FF] sm:text-[40px] sm:leading-[1.15]">
            {t("Simple, fair, artwork-first.", "Simpel, adil, fokus ke karya.")}
          </h2>
          <p className="text-sm text-[#AEB9D2] sm:text-base">
            {t(
              "Quick overview of Draw to Impress rules.",
              "Ringkasan aturan main Draw to Impress Divisi Gambar Inari."
            )}
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-10 md:grid-cols-3">
          <div className="space-y-5">
            <h3 className="text-sm font-bold tracking-wide text-[#8FB0FF]">
              {t("Quality & Privacy", "Kualitas & Privasi")}
            </h3>
            <ul className="space-y-5">
              <li className="fansky-rail pl-4">
                <h4 className="inline-flex items-center gap-2 text-base font-bold text-[#F4F7FF]">
                  <Sparkles className="h-4 w-4 text-[#8FB0FF]" />
                  Lossless Original
                </h4>
                <p className="mt-1 text-sm text-[#AEB9D2]">
                  {t(
                    "Fast WebP previews in the grid, full original resolution in lightbox & downloads.",
                    "Preview ringan di grid, resolusi asli di lightbox & download."
                  )}
                </p>
              </li>
              <li className="fansky-rail pl-4">
                <h4 className="inline-flex items-center gap-2 text-base font-bold text-[#F4F7FF]">
                  <EyeOff className="h-4 w-4 text-[#8FB0FF]" />
                  {t("Blind & Anonymous", "Blind & Anonim")}
                </h4>
                <p className="mt-1 text-sm text-[#AEB9D2]">
                  {t(
                    "Submissions stay hidden until deadline; anonymous names reveal after voting.",
                    "Karya terkunci saat submit dan nama anonim terbuka pas selesai."
                  )}
                </p>
              </li>
            </ul>
          </div>

          <div className="space-y-5">
            <h3 className="text-sm font-bold tracking-wide text-[#8FB0FF]">
              {t("Voting Mechanics", "Mekanik Voting")}
            </h3>
            <ul className="space-y-5">
              <li className="fansky-rail pl-4">
                <h4 className="inline-flex items-center gap-2 text-base font-bold text-[#F4F7FF]">
                  <Vote className="h-4 w-4 text-[#8FB0FF]" />
                  5-Tier Priority
                </h4>
                <p className="mt-1 text-sm text-[#AEB9D2]">
                  {t(
                    "Assign 1–5 tiers (Netherite 5pt → Copper 1pt). Self-voting disabled.",
                    "Alokasi 1–5 tier (Netherite 5pt → Copper 1pt), bebas self-vote."
                  )}
                </p>
              </li>
              <li className="fansky-rail pl-4">
                <h4 className="inline-flex items-center gap-2 text-base font-bold text-[#F4F7FF]">
                  <Layers className="h-4 w-4 text-[#8FB0FF]" />
                  Extension Poll
                </h4>
                <p className="mt-1 text-sm text-[#AEB9D2]">
                  {t(
                    "Auto +3 day extension poll opens if fewer than 5 entries are submitted.",
                    "Otomatis buka poling +3 hari jika peserta masih kurang dari 5."
                  )}
                </p>
              </li>
            </ul>
          </div>

          <div className="space-y-5">
            <h3 className="text-sm font-bold tracking-wide text-[#8FB0FF]">
              Season Leaderboard
            </h3>
            <ul className="space-y-5">
              <li className="fansky-rail pl-4">
                <h4 className="inline-flex items-center gap-2 text-base font-bold text-[#F4F7FF]">
                  <Crown className="h-4 w-4 text-[#FFB27A]" />
                  Placement Points
                </h4>
                <p className="mt-1 text-sm text-[#AEB9D2]">
                  {t(
                    "1st +10 · 2nd +7 · 3rd +5 · Top 6 +3 · Valid entry +1.",
                    "1st +10 · 2nd +7 · 3rd +5 · Rank 4–6 +3 · Submit sah +1."
                  )}
                </p>
              </li>
              <li className="fansky-rail pl-4">
                <h4 className="inline-flex items-center gap-2 text-base font-bold text-[#F4F7FF]">
                  <Trophy className="h-4 w-4 text-[#FFB27A]" />
                  {t("Transparent Tie-Breakers", "Tie-Breaker Transparan")}
                </h4>
                <p className="mt-1 text-sm text-[#AEB9D2]">
                  {t(
                    "Ties resolve by podium count, then total vote points received.",
                    "Seri diselesaikan lewat jumlah podium lalu total vote points."
                  )}
                </p>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* SECTION 3: 3D-TILTED SPIRAL GALAXY CLOSING CTA */}
      <section className="section-lazy-paint cosmos-starfield relative overflow-hidden border-t border-white/[0.08] px-4 py-32 text-center sm:px-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2"
          style={{
            transform: "translate(-50%, -50%) perspective(900px) rotateX(68deg)",
          }}
        >
          <div className="cosmos-spin-slow relative h-[480px] w-[480px] rounded-full">
            <div
              className="absolute inset-0 rounded-full"
              style={{
                background:
                  "conic-gradient(from 0deg, rgba(242,118,27,0.28), rgba(93,135,255,0.18), transparent 42%, rgba(242,118,27,0.22), rgba(143,176,255,0.20), transparent 88%)",
                WebkitMaskImage:
                  "radial-gradient(circle, black 28%, rgba(0,0,0,0.45) 54%, transparent 72%)",
                maskImage:
                  "radial-gradient(circle, black 28%, rgba(0,0,0,0.45) 54%, transparent 72%)",
              }}
            />
            <div className="absolute inset-16 rounded-full bg-[radial-gradient(circle,rgba(255,190,130,0.52)_0%,rgba(242,118,27,0.26)_36%,transparent_72%)]" />
          </div>
        </div>

        <div className="relative mx-auto max-w-xl space-y-5">
          <h2 className="text-3xl font-bold tracking-[-0.025em] text-[#F4F7FF] sm:text-[44px] sm:leading-[1.12]">
            {t("Ready for this edition?", "Siap ikut edisi ini?")}
          </h2>
          <p className="text-sm text-[#AEB9D2] sm:text-base">
            {t(
              "Check the active prompt or browse the current season standings.",
              "Lihat prompt berjalan di Edisi Aktif atau pantau klasemen musim."
            )}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3.5 pt-2">
            <Link
              href="/active"
              className="inline-flex items-center gap-2 rounded-[17.5px] bg-[#F2761B] px-9 py-3.5 text-base font-semibold text-[#070B18] transition-colors hover:bg-[#ff852d]"
            >
              {t("Active Edition", "Edisi Aktif")}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/leaderboard"
              className="inline-flex items-center gap-2 rounded-[17.5px] border border-white/25 px-7 py-3.5 text-sm font-semibold text-[#F4F7FF] transition-colors hover:border-[#8FB0FF]/60 hover:bg-[#5D87FF]/10"
            >
              <Trophy className="h-4 w-4 text-[#FFB27A]" />
              Leaderboard
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
