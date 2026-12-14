"use client";

import Lenis from "lenis";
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

interface CassiopeiaStar {
  id: number;
  starName: string;
  shortLabel: string;
  title: string;
  subtitle: string;
  description: string;
  /** Coordinates in viewBox 0..100 x 0..64 matching Cassiopeia's W geometry */
  x: number;
  y: number;
  align: "left" | "right";
  isNorthStar?: boolean;
  icon: "sparkles" | "lock" | "vote" | "trophy" | "flame";
}

const CASSIOPEIA_STARS: CassiopeiaStar[] = [
  {
    id: 0,
    starName: "Caph",
    shortLabel: "Brief & Ref",
    title: "Tema & Visual Referensi Bulanan",
    subtitle: "Bintang I · Pembukaan Edisi",
    description:
      "Setiap edisi Draw to Impress dimulai dari satu prompt tematik dan visual referensi dari pengurus GA Inari, lengkap dengan countdown otomatis.",
    x: 15,
    y: 11,
    align: "left",
    icon: "sparkles",
  },
  {
    id: 1,
    starName: "Schedar",
    shortLabel: "Blind Vault",
    title: "Upload Lossless & Brankas Terkunci",
    subtitle: "Bintang II · Periode Pengumpulan",
    description:
      "Unggah karya PNG, JPG, atau WEBP resolusi asli tanpa kompresi. Selama fase submit, galeri terkunci dan mendukung mode Anonim biar voting bebas bias.",
    x: 31,
    y: 35,
    align: "right",
    icon: "lock",
  },
  {
    id: 2,
    starName: "Gamma Cas",
    shortLabel: "Poll & 5-Tier Vote",
    title: "Extension Poll & Tiered Voting",
    subtitle: "Bintang III · Penilaian Peserta",
    description:
      "Jika karya masih di bawah 5 saat tenggat habis, poling perpanjangan +3 hari terbuka 24 jam. Saat voting aktif, alokasikan 1–5 tier (Netherite 5pt sampai Copper 1pt).",
    x: 49,
    y: 33,
    align: "left",
    icon: "vote",
  },
  {
    id: 3,
    starName: "Ruchbah",
    shortLabel: "Hall of Fame",
    title: "Reveal Pemenang & Arsip Lossless",
    subtitle: "Bintang IV · Penobatan Edisi",
    description:
      "Begitu voting ditutup, seluruh karya anonim terungkap. Top 3 Winners & Honorable Mentions (Rank 4–6) dipajang bersama tombol unduh ZIP resolusi penuh.",
    x: 62,
    y: 55,
    align: "right",
    icon: "trophy",
  },
  {
    id: 4,
    starName: "Segin",
    shortLabel: "Leaderboard",
    title: "Akumulasi Poin Season Leaderboard",
    subtitle: "Bintang V · Klasemen Musim",
    description:
      "Placement points yang adil lintas edisi: Juara 1 (+10), Juara 2 (+7), Juara 3 (+5), Rank 4–6 (+3), dan tiap partisipan valid (+1) diakumulasi ke Leaderboard.",
    x: 84,
    y: 34,
    align: "left",
    isNorthStar: true,
    icon: "flame",
  },
];

function clamp(v: number, min = 0, max = 1): number {
  return Math.min(max, Math.max(min, v));
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - clamp(t), 3);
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

export default function TourPage() {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const [progress, setProgress] = useState(0);
  const [dockSelectedIdx, setDockSelectedIdx] = useState(4);

  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.25,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 0.9,
      touchMultiplier: 1.2,
    });
    lenisRef.current = lenis;

    let rafId = 0;
    let lastProgress = -1;

    const tick = (time: number) => {
      lenis.raf(time);

      const track = trackRef.current;
      if (track) {
        const rect = track.getBoundingClientRect();
        const scrollable = Math.max(1, track.offsetHeight - window.innerHeight);
        const nextProgress = clamp(-rect.top / scrollable);
        if (Math.abs(nextProgress - lastProgress) > 0.0004) {
          lastProgress = nextProgress;
          setProgress(nextProgress);
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  const scrollToTrackFraction = (fraction: number) => {
    const track = trackRef.current;
    if (!track) return;
    const trackTop = window.scrollY + track.getBoundingClientRect().top;
    const scrollable = Math.max(1, track.offsetHeight - window.innerHeight);
    const targetY = trackTop + scrollable * fraction;

    if (lenisRef.current) {
      lenisRef.current.scrollTo(targetY, { duration: 1.4 });
    } else {
      window.scrollTo({ top: targetY, behavior: "smooth" });
    }
  };

  const scrollToCapabilities = () => {
    const target = document.getElementById("capabilities");
    if (!target) return;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(target, { offset: -68, duration: 1.2 });
    } else {
      target.scrollIntoView({ behavior: "smooth" });
    }
  };

  // --- Scroll-scrubbed phase math (0.0 -> 1.0) ---
  // Stage 0: Hero (0.00 -> 0.14)
  const heroOpacity = clamp(1 - progress / 0.12);
  const heroLift = -progress * 260;

  // Constellation visibility (fades in 0.10 -> 0.18, stays visible through 1.0)
  const constellationOpacity = easeOutCubic(clamp((progress - 0.09) / 0.09));

  // Stages 1..5 storytelling progress across 0.15 -> 0.78
  const storySpanStart = 0.15;
  const storySpanEnd = 0.78;
  const storyRaw = clamp((progress - storySpanStart) / (storySpanEnd - storySpanStart));
  const storyExactIdx = storyRaw * (CASSIOPEIA_STARS.length - 0.001);
  const scrollActiveIdx = Math.min(
    CASSIOPEIA_STARS.length - 1,
    Math.floor(storyExactIdx)
  );

  // Stage 6: Dock constellation left + slide explorer list right (0.79 -> 0.90)
  const dockT = easeOutCubic(clamp((progress - 0.79) / 0.11));
  const isDocked = dockT > 0.55;

  // Story callout visibility (fades in after hero, fades out as constellation docks)
  const calloutEnvelope =
    easeOutCubic(clamp((progress - 0.13) / 0.06)) * (1 - dockT);

  const displayedIdx = isDocked ? dockSelectedIdx : scrollActiveIdx;
  const activeStar = CASSIOPEIA_STARS[scrollActiveIdx] ?? CASSIOPEIA_STARS[0];

  // Segment draw progress for each of the 4 Cassiopeia edges
  const getSegmentDraw = (segIndex: number): number => {
    if (dockT > 0.05) return 1;
    // Star 0 is visible at storyRaw=0; segment 0 draws as we scroll 0.10 -> 0.24, etc.
    const segStart = (segIndex + 0.35) / CASSIOPEIA_STARS.length;
    const segEnd = (segIndex + 1.05) / CASSIOPEIA_STARS.length;
    return easeOutCubic(clamp((storyRaw - segStart) / (segEnd - segStart)));
  };

  const getStarLit = (starIdx: number): boolean => {
    if (dockT > 0.05) return true;
    if (starIdx === 0) return progress >= 0.12;
    return getSegmentDraw(starIdx - 1) >= 0.88;
  };

  const handleStarClick = (idx: number) => {
    if (isDocked) {
      setDockSelectedIdx(idx);
      return;
    }
    const targetStoryFraction =
      storySpanStart +
      ((idx + 0.45) / CASSIOPEIA_STARS.length) * (storySpanEnd - storySpanStart);
    scrollToTrackFraction(targetStoryFraction);
  };

  return (
    <div className="bg-[#070B18] text-[#F4F7FF]">
      {/* =====================================================================
          UNIFIED STICKY COSMIC STORYTELLING TRACK (Hero -> Cassiopeia -> Dock)
          ===================================================================== */}
      <div
        ref={trackRef}
        className="relative h-[470vh] w-full bg-[#070B18]"
      >
        <div className="sticky top-[68px] flex h-[calc(100vh-68px)] w-full flex-col justify-center overflow-hidden">
          {/* Parallax Starfield & Dual Nebula Layers */}
          <div
            aria-hidden="true"
            className="cosmos-starfield pointer-events-none absolute -inset-y-16 inset-x-0"
            style={{
              transform: `translate3d(0, ${-progress * 44}px, 0)`,
            }}
          />
          <div
            aria-hidden="true"
            className="cosmos-twinkle pointer-events-none absolute inset-0"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 transition-opacity duration-500"
            style={{
              background:
                displayedIdx === 4
                  ? "radial-gradient(ellipse 52% 45% at 72% 42%, rgba(242,118,27,0.14), transparent 68%), radial-gradient(ellipse 55% 45% at 24% 38%, rgba(93,135,255,0.14), transparent 70%)"
                  : "radial-gradient(ellipse 58% 48% at 50% 34%, rgba(93,135,255,0.16), transparent 68%), radial-gradient(ellipse 42% 38% at 84% 48%, rgba(242,118,27,0.08), transparent 70%)",
            }}
          />

          {/* STAGE 0: HERO (Centered, smoothly fades & lifts out on scroll) */}
          <div
            className="absolute inset-0 z-20 flex flex-col items-center justify-center px-4 text-center sm:px-6"
            style={{
              opacity: heroOpacity,
              transform: `translate3d(0, ${heroLift}px, 0)`,
              pointerEvents: heroOpacity < 0.08 ? "none" : "auto",
            }}
          >
            <div className="mx-auto max-w-3xl space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#8FB0FF]/30 bg-[#5D87FF]/12 px-4 py-1 text-xs font-semibold text-[#8FB0FF]">
                <Sparkles className="h-3.5 w-3.5 text-[#FFB27A]" />
                Divisi Gambar · UKM Inari IPB University
              </div>

              <h1 className="text-4xl font-bold tracking-[-0.03em] text-[#F4F7FF] sm:text-[58px] sm:leading-[1.1]">
                Mulai berkarya.{" "}
                <span className="bg-gradient-to-r from-[#8FB0FF] via-[#F4F7FF] to-[#FFB27A] bg-clip-text text-transparent">
                  Raih podium DTI.
                </span>
              </h1>

              <p className="mx-auto max-w-xl text-base leading-relaxed text-[#AEB9D2] sm:text-lg">
                Tema bulanan, brankas lossless, tiered voting rahasia, hingga
                akumulasi Season Leaderboard — semua dalam satu ruang.
              </p>

              <p className="text-sm font-medium text-[#F4F7FF]/90">
                File asli PNG / JPG / WEBP dijaga tanpa kompresi.
              </p>

              <div className="flex flex-wrap items-center justify-center gap-3.5 pt-2">
                <button
                  type="button"
                  onClick={() => scrollToTrackFraction(0.2)}
                  className="rounded-[17.5px] bg-[#F4F7FF] px-7 py-3 text-sm font-semibold text-[#070B18] transition-colors hover:bg-white"
                >
                  Take the tour
                </button>
                <Link
                  href="/"
                  className="rounded-[17.5px] border border-white/35 px-7 py-3 text-sm font-semibold text-[#F4F7FF] transition-colors hover:border-[#8FB0FF]/70 hover:bg-[#5D87FF]/10"
                >
                  Masuk Active Edition
                </Link>
              </div>
            </div>

            <button
              type="button"
              onClick={() => scrollToTrackFraction(0.2)}
              className="mt-14 inline-flex flex-col items-center gap-1.5 text-xs font-medium text-[#AEB9D2] transition-colors hover:text-[#F4F7FF]"
            >
              <span>Scroll untuk menjelajahi Cassiopeia</span>
              <ChevronDown className="h-4 w-4 animate-bounce text-[#8FB0FF]" />
            </button>
          </div>

          {/* STAGES 1–6: CASSIOPEIA CONSTELLATION + FLOATING CALLOUT / DOCKED EXPLORER */}
          <div
            className="relative z-10 mx-auto flex h-full w-full max-w-7xl flex-col justify-center px-4 sm:px-8"
            style={{
              opacity: constellationOpacity,
              pointerEvents: constellationOpacity < 0.1 ? "none" : "auto",
            }}
          >
            {/* Subtle top stage progress indicator */}
            <div className="pointer-events-none absolute inset-x-4 top-5 flex items-center justify-between text-[11px] font-medium text-[#AEB9D2]/75 sm:inset-x-8">
              <span className="inline-flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-[#8FB0FF]" />
                Cassiopeia · Konstelasi Seni &amp; Alur DTI
              </span>
              <span className="font-mono">
                {isDocked
                  ? "Klik bintang untuk eksplor"
                  : `${scrollActiveIdx + 1} / ${CASSIOPEIA_STARS.length}`}
              </span>
            </div>

            {/* Interactive Canvas Layer */}
            <div className="relative flex flex-1 flex-col justify-center lg:flex-row lg:items-center">
              {/* CASSIOPEIA SKY GROUP:
                  Centered & upper during scroll stages (dockT=0),
                  smoothly docks to left half on lg+ when dockT -> 1 */}
              <div
                className="tour-constellation-stage relative transition-none"
                style={
                  {
                    "--dock-t": dockT,
                    transform: `translate3d(0, ${-34 * (1 - dockT)}px, 0) scale(${
                      1 - dockT * 0.08
                    })`,
                  } as CSSProperties
                }
              >
                <div className="relative mx-auto aspect-[100/64] w-full max-w-[740px]">
                  {/* Cassiopeia SVG Lines */}
                  <svg
                    viewBox="0 0 100 64"
                    className="h-full w-full overflow-visible"
                    aria-hidden="true"
                  >
                    <defs>
                      <filter id="cassiopeia-glow" x="-40%" y="-40%" width="180%" height="180%">
                        <feGaussianBlur stdDeviation="1.1" result="blur" />
                        <feMerge>
                          <feMergeNode in="blur" />
                          <feMergeNode in="SourceGraphic" />
                        </feMerge>
                      </filter>
                    </defs>

                    {/* Faint dashed guide constellation */}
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
                          strokeOpacity="0.26"
                          strokeWidth="0.32"
                          strokeDasharray="1.1 1.7"
                        />
                      );
                    })}

                    {/* Continuously scroll-drawn luminous lines */}
                    {CASSIOPEIA_STARS.slice(0, -1).map((star, idx) => {
                      const next = CASSIOPEIA_STARS[idx + 1];
                      const draw = getSegmentDraw(idx);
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
                          strokeWidth="0.58"
                          strokeLinecap="round"
                          filter="url(#cassiopeia-glow)"
                        />
                      );
                    })}
                  </svg>

                  {/* 5 Luminous Cassiopeia Star Nodes */}
                  {CASSIOPEIA_STARS.map((star, idx) => {
                    const isLit = getStarLit(idx);
                    const isCurrent = displayedIdx === idx;
                    const warm = Boolean(star.isNorthStar);

                    return (
                      <button
                        key={star.id}
                        type="button"
                        onClick={() => handleStarClick(idx)}
                        style={{
                          left: `${star.x}%`,
                          top: `${(star.y / 64) * 100}%`,
                        }}
                        aria-label={`${star.starName}: ${star.title}`}
                        className="group absolute -translate-x-1/2 -translate-y-1/2 p-4 focus:outline-none"
                      >
                        {/* Outer blue/amber radial bloom (matches Cassiopeia photo glow) */}
                        <span
                          aria-hidden="true"
                          className={`pointer-events-none absolute left-1/2 top-1/2 rounded-full transition-all duration-500 ${
                            isCurrent ? "cosmos-star-pulse" : "-translate-x-1/2 -translate-y-1/2"
                          }`}
                          style={{
                            width: isCurrent ? "62px" : isLit ? "42px" : "20px",
                            height: isCurrent ? "62px" : isLit ? "42px" : "20px",
                            background: warm
                              ? isLit || isCurrent
                                ? "radial-gradient(circle, rgba(255,190,130,0.9) 0%, rgba(242,118,27,0.48) 38%, transparent 72%)"
                                : "radial-gradient(circle, rgba(255,178,122,0.28) 0%, transparent 70%)"
                              : isLit || isCurrent
                              ? "radial-gradient(circle, rgba(244,247,255,0.95) 0%, rgba(93,135,255,0.52) 40%, transparent 74%)"
                              : "radial-gradient(circle, rgba(158,180,255,0.24) 0%, transparent 70%)",
                          }}
                        />

                        {/* Crisp white-hot star core */}
                        <span
                          className={`relative block rounded-full transition-all duration-300 ${
                            warm
                              ? isCurrent
                                ? "h-3.5 w-3.5 bg-[#FFF4E8] shadow-[0_0_16px_#F2761B]"
                                : isLit
                                ? "h-2.5 w-2.5 bg-[#FFB27A]"
                                : "h-2 w-2 bg-[#FFB27A]/40 group-hover:bg-[#FFB27A]"
                              : isCurrent
                              ? "h-3.5 w-3.5 bg-white shadow-[0_0_16px_#8FB0FF]"
                              : isLit
                              ? "h-2.5 w-2.5 bg-[#EAF0FF]"
                              : "h-2 w-2 bg-[#9EB4FF]/35 group-hover:bg-[#8FB0FF]"
                          }`}
                        />

                        {/* Constellation Star Label */}
                        <span
                          className={`pointer-events-none absolute left-1/2 whitespace-nowrap text-[11px] font-semibold tracking-wide transition-all duration-300 -translate-x-1/2 ${
                            idx === 3 ? "top-8" : "-top-2"
                          } ${
                            warm
                              ? isCurrent || isLit
                                ? "text-[#FFB27A]"
                                : "text-[#FFB27A]/45"
                              : isCurrent
                              ? "text-[#8FB0FF]"
                              : isLit
                              ? "text-[#F4F7FF]/90"
                              : "text-[#AEB9D2]/40 group-hover:text-[#AEB9D2]"
                          }`}
                        >
                          {star.shortLabel}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* "Learn more v" cue under docked Cassiopeia */}
                {isDocked && (
                  <div
                    className="mt-4 flex flex-wrap items-center justify-center gap-4 text-xs lg:justify-start lg:pl-8"
                    style={{ opacity: dockT }}
                  >
                    <Link
                      href="/leaderboard"
                      className="inline-flex items-center gap-1.5 font-semibold text-[#FFB27A] hover:underline"
                    >
                      <Flame className="h-3.5 w-3.5" />
                      Buka Season Leaderboard
                    </Link>
                    <button
                      type="button"
                      onClick={scrollToCapabilities}
                      className="inline-flex items-center gap-1 font-medium text-[#8FB0FF] hover:text-[#F4F7FF]"
                    >
                      Detail aturan
                      <ChevronDown className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>

              {/* STAGES 1–5 FLOATING CALLOUT (Frameless in open sky, alternates left/right) */}
              {calloutEnvelope > 0.02 && (
                <div
                  className="pointer-events-none absolute inset-x-0 bottom-8 z-20 mx-auto max-w-5xl px-4 sm:bottom-12"
                  style={{ opacity: calloutEnvelope }}
                >
                  <div
                    className={`flex items-start gap-4 ${
                      activeStar.align === "right"
                        ? "md:ml-auto md:max-w-lg md:flex-row-reverse md:text-right"
                        : "md:mr-auto md:max-w-lg"
                    }`}
                  >
                    {/* Glowing beacon dot + horizontal hairline */}
                    <div className="mt-2.5 hidden shrink-0 items-center md:flex">
                      <span
                        className={`h-2.5 w-2.5 rounded-full ${
                          activeStar.isNorthStar
                            ? "bg-[#F2761B] shadow-[0_0_14px_#F2761B]"
                            : "bg-[#8FB0FF] shadow-[0_0_14px_#8FB0FF]"
                        }`}
                      />
                      <span
                        className={`h-px w-10 ${
                          activeStar.isNorthStar
                            ? "bg-gradient-to-r from-[#F2761B]/70 to-transparent"
                            : "bg-gradient-to-r from-[#8FB0FF]/70 to-transparent"
                        }`}
                      />
                    </div>

                    <div className="space-y-2">
                      <div
                        className={`inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider ${
                          activeStar.isNorthStar
                            ? "text-[#FFB27A]"
                            : "text-[#8FB0FF]"
                        }`}
                      >
                        {renderStarIcon(activeStar.icon, activeStar.isNorthStar)}
                        <span>{activeStar.subtitle}</span>
                      </div>
                      <h2 className="text-2xl font-bold tracking-[-0.025em] text-[#F4F7FF] sm:text-3xl">
                        {activeStar.title}
                      </h2>
                      <p className="text-sm leading-relaxed text-[#AEB9D2] sm:text-base">
                        {activeStar.description}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* STAGE 6: DOCKED RIGHT-HAND INTERACTIVE LIST (Frameless fansky-rail) */}
              <div
                className="tour-explorer-panel mt-6 lg:mt-0 lg:pl-8"
                style={
                  {
                    "--dock-t": dockT,
                    opacity: dockT,
                    transform: `translate3d(${(1 - dockT) * 32}px, 0, 0)`,
                    pointerEvents: dockT < 0.3 ? "none" : "auto",
                    display: dockT < 0.02 ? "none" : "block",
                  } as CSSProperties
                }
              >
                <div className="mb-4 text-xs font-bold uppercase tracking-wider text-[#8FB0FF]">
                  5 Bintang Cassiopeia · Klik untuk Detail
                </div>
                <ul className="space-y-2.5">
                  {CASSIOPEIA_STARS.map((star, idx) => {
                    const active = dockSelectedIdx === idx;
                    return (
                      <li key={star.id}>
                        <button
                          type="button"
                          onClick={() => setDockSelectedIdx(idx)}
                          data-active={active}
                          className={`fansky-rail w-full px-4 py-3 text-left transition-all ${
                            star.isNorthStar ? "fansky-rail-warm" : ""
                          } ${
                            active
                              ? "bg-white/[0.03]"
                              : "bg-transparent hover:bg-white/[0.02]"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-2.5">
                              {renderStarIcon(star.icon, star.isNorthStar)}
                              <span
                                className={`text-sm font-bold ${
                                  star.isNorthStar && active
                                    ? "text-[#FFB27A]"
                                    : active
                                    ? "text-[#F4F7FF]"
                                    : "text-[#AEB9D2]"
                                }`}
                              >
                                {star.title}
                              </span>
                            </span>
                            <span className="font-mono text-[10px] text-[#AEB9D2]/60">
                              {star.starName}
                            </span>
                          </div>
                          {active && (
                            <p className="mt-1.5 pl-6 text-xs leading-relaxed text-[#AEB9D2]">
                              {star.description}
                            </p>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* =====================================================================
          SECTION 2: POST-LAUNCH / RULES 3-COLUMN FRAMELESS CAPABILITIES
          ===================================================================== */}
      <section
        id="capabilities"
        className="mx-auto max-w-7xl border-t border-white/[0.08] px-4 py-24 sm:px-8"
      >
        <div className="max-w-2xl space-y-3">
          <h2 className="text-3xl font-bold tracking-[-0.025em] text-[#F4F7FF] sm:text-[40px] sm:leading-[1.15]">
            Dibuat khusus untuk alur berkarya GA Inari
          </h2>
          <p className="text-sm leading-relaxed text-[#AEB9D2] sm:text-base">
            Setiap fase edisi dirancang supaya fokus utamanya tetap ilustrasi —
            adil, transparan, dan terarsip rapi.
          </p>
        </div>

        <div className="mt-14 grid grid-cols-1 gap-10 md:grid-cols-3">
          <div className="space-y-5">
            <h3 className="text-sm font-bold tracking-wide text-[#8FB0FF]">
              Blind Vault &amp; Kualitas
            </h3>
            <ul className="space-y-5">
              <li className="fansky-rail pl-4">
                <h4 className="inline-flex items-center gap-2 text-base font-bold text-[#F4F7FF]">
                  <Sparkles className="h-4 w-4 text-[#8FB0FF]" />
                  Arsip Lossless Asli
                </h4>
                <p className="mt-1 text-sm leading-relaxed text-[#AEB9D2]">
                  Grid memakai WebP ringan, sedangkan Lightbox &amp; tombol
                  Download selalu menyajikan file resolusi asli tanpa re-encode.
                </p>
              </li>
              <li className="fansky-rail pl-4">
                <h4 className="inline-flex items-center gap-2 text-base font-bold text-[#F4F7FF]">
                  <EyeOff className="h-4 w-4 text-[#8FB0FF]" />
                  Mode Anonim &amp; Segel Submit
                </h4>
                <p className="mt-1 text-sm leading-relaxed text-[#AEB9D2]">
                  Karya terkunci sampai tenggat submission berakhir dan nama
                  artist anonim baru dibuka saat edisi selesai.
                </p>
              </li>
            </ul>
          </div>

          <div className="space-y-5">
            <h3 className="text-sm font-bold tracking-wide text-[#8FB0FF]">
              Mekanik Voting Adil
            </h3>
            <ul className="space-y-5">
              <li className="fansky-rail pl-4">
                <h4 className="inline-flex items-center gap-2 text-base font-bold text-[#F4F7FF]">
                  <Vote className="h-4 w-4 text-[#8FB0FF]" />
                  5-Tier Priority System
                </h4>
                <p className="mt-1 text-sm leading-relaxed text-[#AEB9D2]">
                  Netherite (5), Diamond (4), Gold (3), Iron (2), Copper (1).
                  Tidak wajib isi semua 5 slot, tidak bisa vote karya sendiri.
                </p>
              </li>
              <li className="fansky-rail pl-4">
                <h4 className="inline-flex items-center gap-2 text-base font-bold text-[#F4F7FF]">
                  <Layers className="h-4 w-4 text-[#8FB0FF]" />
                  Extension Poll Otomatis
                </h4>
                <p className="mt-1 text-sm leading-relaxed text-[#AEB9D2]">
                  Jika peserta masih di bawah 5 saat tenggat habis, poling
                  perpanjangan +3 hari terbuka otomatis selama 24 jam.
                </p>
              </li>
            </ul>
          </div>

          <div className="space-y-5">
            <h3 className="text-sm font-bold tracking-wide text-[#8FB0FF]">
              Musim &amp; Leaderboard
            </h3>
            <ul className="space-y-5">
              <li className="fansky-rail pl-4">
                <h4 className="inline-flex items-center gap-2 text-base font-bold text-[#F4F7FF]">
                  <Crown className="h-4 w-4 text-[#FFB27A]" />
                  Placement Points Konsisten
                </h4>
                <p className="mt-1 text-sm leading-relaxed text-[#AEB9D2]">
                  Juara 1 (+10), Juara 2 (+7), Juara 3 (+5), Rank 4–6 (+3), dan
                  setiap submit sah (+1) — tetap adil walau jumlah voter berubah.
                </p>
              </li>
              <li className="fansky-rail pl-4">
                <h4 className="inline-flex items-center gap-2 text-base font-bold text-[#F4F7FF]">
                  <Trophy className="h-4 w-4 text-[#FFB27A]" />
                  Podium &amp; Tie-Breaker Transparan
                </h4>
                <p className="mt-1 text-sm leading-relaxed text-[#AEB9D2]">
                  Menampilkan total DTI yang diikuti, perolehan podium, dan total
                  raw vote points sebagai penentu seri.
                </p>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* =====================================================================
          SECTION 3: 3D-TILTED SPIRAL GALAXY CLOSING CTA
          ===================================================================== */}
      <section className="cosmos-starfield relative overflow-hidden border-t border-white/[0.08] px-4 py-32 text-center sm:px-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
          style={{
            transform: "translate(-50%, -50%) perspective(900px) rotateX(68deg)",
          }}
        >
          <div className="cosmos-spin-slow relative h-[520px] w-[520px] rounded-full">
            <div className="absolute inset-0 rounded-full bg-[conic-gradient(from_0deg,rgba(242,118,27,0.34),rgba(93,135,255,0.22),transparent_42%,rgba(242,118,27,0.26),rgba(143,176,255,0.24),transparent_88%)] blur-2xl" />
            <div className="absolute inset-20 rounded-full bg-[radial-gradient(circle,rgba(255,190,130,0.65)_0%,rgba(242,118,27,0.35)_34%,transparent_70%)] blur-xl" />
          </div>
        </div>

        <div className="relative mx-auto max-w-2xl space-y-6">
          <h2 className="text-3xl font-bold tracking-[-0.025em] text-[#F4F7FF] sm:text-[44px] sm:leading-[1.15]">
            Siap setor ilustrasi terbaikmu di edisi ini?
          </h2>
          <p className="text-sm text-[#AEB9D2] sm:text-base">
            Buka Active Edition untuk lihat prompt yang sedang berjalan, atau
            cek posisi klasemen di Season Leaderboard.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3.5 pt-2">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-[17.5px] bg-[#F2761B] px-10 py-3.5 text-base font-semibold text-[#070B18] transition-colors hover:bg-[#ff852d]"
            >
              Masuk Active Edition
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/leaderboard"
              className="inline-flex items-center gap-2 rounded-[17.5px] border border-white/25 px-7 py-3.5 text-sm font-semibold text-[#F4F7FF] transition-colors hover:border-[#8FB0FF]/60 hover:bg-[#5D87FF]/10"
            >
              <Trophy className="h-4 w-4 text-[#FFB27A]" />
              Lihat Leaderboard
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
