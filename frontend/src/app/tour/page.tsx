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
  /** Unified percentage coordinates inside the sticky stage (0..100 x 0..100) */
  x: number;
  y: number;
  /** Callout beacon origin in the exact same coordinate space (0..100 x 0..100) */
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
    shortLabel: "Brief & Ref",
    title: "Tema & Visual Referensi Bulanan",
    subtitle: "Bintang I · Pembukaan Edisi",
    description:
      "Setiap edisi Draw to Impress dimulai dari satu prompt tematik dan visual referensi dari pengurus GA Inari, lengkap dengan countdown otomatis.",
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
    shortLabel: "Blind Vault",
    title: "Upload Lossless & Brankas Terkunci",
    subtitle: "Bintang II · Periode Pengumpulan",
    description:
      "Unggah karya PNG, JPG, atau WEBP resolusi asli tanpa kompresi. Selama fase submit, galeri terkunci dan mendukung mode Anonim biar voting bebas bias.",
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
    shortLabel: "Poll & 5-Tier Vote",
    title: "Extension Poll & Tiered Voting",
    subtitle: "Bintang III · Penilaian Peserta",
    description:
      "Jika karya masih di bawah 5 saat tenggat habis, poling perpanjangan +3 hari terbuka 24 jam. Saat voting aktif, alokasikan 1–5 tier (Netherite 5pt sampai Copper 1pt).",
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
    shortLabel: "Hall of Fame",
    title: "Reveal Pemenang & Arsip Lossless",
    subtitle: "Bintang IV · Penobatan Edisi",
    description:
      "Begitu voting ditutup, seluruh karya anonim terungkap. Top 3 Winners & Honorable Mentions (Rank 4–6) dipajang bersama tombol unduh ZIP resolusi penuh.",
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
    shortLabel: "Leaderboard",
    title: "Akumulasi Poin Season Leaderboard",
    subtitle: "Bintang V · Klasemen Musim",
    description:
      "Placement points yang adil lintas edisi: Juara 1 (+10), Juara 2 (+7), Juara 3 (+5), Rank 4–6 (+3), dan tiap partisipan valid (+1) diakumulasi ke Leaderboard.",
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
      wheelMultiplier: 0.88,
      touchMultiplier: 1.15,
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
        if (Math.abs(nextProgress - lastProgress) > 0.00025) {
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
      lenisRef.current.scrollTo(targetY, { duration: 1.35 });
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

  // --- Pure continuous scroll phases (ZERO discrete state flips!) ---
  const heroT = clamp(progress / 0.12);
  const heroOpacity = 1 - easeOutCubic(heroT);
  const heroLift = -heroT * 110;

  const constellationOpacity = easeOutCubic(clamp((progress - 0.08) / 0.09));

  // Dock transition: 0.81 -> 0.93
  const dockT = easeInOutCubic(clamp((progress - 0.81) / 0.12));
  const isDocked = dockT > 0.55;

  // Gradual continuous warm nebula crossfade as we approach & ignite Star 5 (Segin)
  const scrollWarmMix = easeOutCubic(clamp((progress - 0.62) / 0.22));
  const dockWarmBoost = isDocked && dockSelectedIdx === 4 ? 1 : 0.35;
  const warmNebulaOpacity =
    scrollWarmMix * (1 - dockT) + dockWarmBoost * dockT;
  const coolNebulaOpacity = 1 - warmNebulaOpacity * 0.38;

  // Per-star continuous metrics
  const starMetrics = CASSIOPEIA_STARS.map((star, i) => {
    const sliceStart = STORY_START + i * SLICE_LEN;
    const u = (progress - sliceStart) / SLICE_LEN;

    // Continuous callout move-in (0..0.24), drift (0.24..0.68), move-out (0.68..0.92)
    const enterT = easeOutCubic(clamp(u / 0.24));
    const driftT = clamp((u - 0.24) / 0.44);
    const exitT = easeInOutCubic(clamp((u - 0.68) / 0.24));

    const calloutOpacity =
      u < 0 || u > 1
        ? 0
        : enterT * (1 - exitT) * (1 - dockT);
    const calloutY =
      (1 - enterT) * 34 - driftT * 14 - exitT * 30;

    // Flying star animation: detaches from callout beacon at u=0.62 and lands on constellation star at u=0.98
    const flightT = easeInOutCubic(clamp((u - 0.62) / 0.36));
    const isFlying = u >= 0.62 && u <= 1.0 && dockT < 0.2;

    const midX = (star.beaconX + star.x) / 2;
    const midY = Math.min(star.beaconY, star.y) - 8;
    const flyX = quadBezier(star.beaconX, midX, star.x, flightT);
    const flyY = quadBezier(star.beaconY, midY, star.y, flightT);

    // Trail point slightly behind the flying orb
    const trailT = easeInOutCubic(clamp((u - 0.62) / 0.36 - 0.08));
    const trailX = quadBezier(star.beaconX, midX, star.x, trailT);
    const trailY = quadBezier(star.beaconY, midY, star.y, trailT);

    // Arrival ignition: star smoothly blooms from dim -> blazing right as flying orb arrives (u 0.90 -> 1.04)
    const arrivalIgnite = easeOutCubic(clamp((u - 0.9) / 0.14));
    // Soft anticipatory halo while this star's story card is active on screen
    const storyFocus =
      u >= 0 && u <= 1 ? enterT * (1 - exitT) * (1 - dockT) : 0;
    // Arrival shockwave flare right when orb hits the constellation node
    const arrivalFlare =
      u >= 0.92 && u <= 1.16
        ? Math.sin(clamp((u - 0.92) / 0.24) * Math.PI)
        : 0;

    const dockFocus =
      dockT * (dockSelectedIdx === i ? 1 : 0);

    // Continuous lit level (0 = unvisited dim star, 1 = permanently ignited)
    const litLevel = clamp(Math.max(arrivalIgnite, dockT));
    // Continuous active highlight level (0..1)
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

  // Edge i connects star i -> star i+1; draws smoothly once star i+1 ignites (or while docked)
  const getEdgeDraw = (edgeIdx: number): number => {
    if (dockT > 0.02) return clamp(Math.max(dockT, starMetrics[edgeIdx + 1]?.litLevel ?? 0));
    const nextSliceStart = STORY_START + (edgeIdx + 1) * SLICE_LEN;
    const nextU = (progress - nextSliceStart) / SLICE_LEN;
    // Draw beam smoothly right as Star (edgeIdx+1) arrives & ignites
    return easeOutCubic(clamp((nextU - 0.92) / 0.16));
  };

  // Current readable stage index for top-right counter only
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
      {/* =====================================================================
          UNIFIED STICKY COSMIC STORYTELLING TRACK (Hero -> Cassiopeia -> Dock)
          ===================================================================== */}
      <div ref={trackRef} className="relative h-[560vh] w-full bg-[#070B18]">
        <div className="sticky top-[68px] h-[calc(100vh-68px)] w-full overflow-hidden">
          {/* Multi-layer continuous parallax starfields */}
          <div
            aria-hidden="true"
            className="cosmos-starfield pointer-events-none absolute -inset-y-28 -inset-x-10"
            style={{
              transform: `translate3d(${-progress * 18}px, ${-progress * 96}px, 0)`,
            }}
          />
          <div
            aria-hidden="true"
            className="cosmos-twinkle pointer-events-none absolute -inset-y-28 -inset-x-10"
            style={{
              transform: `translate3d(${progress * 14}px, ${-progress * 155}px, 0)`,
            }}
          />

          {/* Continuous Cool Nebula Layer (no abrupt background string swap!) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              opacity: coolNebulaOpacity,
              transform: `translate3d(${-progress * 26}px, ${-progress * 30}px, 0)`,
              background:
                "radial-gradient(ellipse 60% 50% at 48% 34%, rgba(93,135,255,0.18), transparent 68%), radial-gradient(ellipse 46% 42% at 18% 68%, rgba(73,190,255,0.09), transparent 70%)",
            }}
          />

          {/* Continuous Warm Nebula Layer (smoothly crossfades in via opacity) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              opacity: warmNebulaOpacity,
              transform: `translate3d(${progress * 20}px, ${-progress * 22}px, 0)`,
              background:
                "radial-gradient(ellipse 52% 48% at 74% 38%, rgba(242,118,27,0.17), transparent 66%), radial-gradient(ellipse 46% 42% at 24% 44%, rgba(93,135,255,0.12), transparent 72%)",
            }}
          />

          {/* STAGE 0: HERO (Centered, smoothly lifts & fades out on scroll) */}
          <div
            className="absolute inset-0 z-20 flex flex-col items-center justify-center px-4 text-center sm:px-6"
            style={{
              opacity: heroOpacity,
              transform: `translate3d(0, ${heroLift}px, 0) scale(${1 - heroT * 0.03})`,
              pointerEvents: heroOpacity < 0.06 ? "none" : "auto",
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
                  onClick={() => scrollToTrackFraction(STORY_START + 0.35 * SLICE_LEN)}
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
              onClick={() => scrollToTrackFraction(STORY_START + 0.35 * SLICE_LEN)}
              className="mt-14 inline-flex flex-col items-center gap-1.5 text-xs font-medium text-[#AEB9D2] transition-colors hover:text-[#F4F7FF]"
            >
              <span>Scroll untuk menjelajahi Cassiopeia</span>
              <ChevronDown className="h-4 w-4 animate-bounce text-[#8FB0FF]" />
            </button>
          </div>

          {/* =================================================================
              STAGES 1–6: UNIFIED COORDINATE SPACE FOR CASSIOPEIA + FLIGHT + DOCK
              ================================================================= */}
          <div
            className="relative z-10 mx-auto h-full w-full max-w-6xl px-4 sm:px-8"
            style={{
              opacity: constellationOpacity,
              pointerEvents: constellationOpacity < 0.08 ? "none" : "auto",
            }}
          >
            {/* Top-bar subtle progress label */}
            <div className="pointer-events-none absolute inset-x-4 top-5 z-30 flex items-center justify-between text-[11px] font-medium text-[#AEB9D2]/80 sm:inset-x-8">
              <span className="inline-flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-[#8FB0FF]" />
                Cassiopeia · Konstelasi Seni &amp; Alur DTI
              </span>
              <span className="font-mono">
                {isDocked
                  ? "Klik bintang untuk eksplor"
                  : `${counterIdx + 1} / ${CASSIOPEIA_STARS.length}`}
              </span>
            </div>

            {/* CASSIOPEIA CONSTELLATION + FLYING STAR LAYER (Same 0..100 coordinate space!) */}
            <div
              className="tour-sky-layer absolute inset-0"
              style={{ "--dock-t": dockT } as CSSProperties}
            >
              {/* SVG Layer: Dashed Guides, Solid Lit Lines, and Comet Flight Trails */}
              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
                aria-hidden="true"
              >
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
                      strokeOpacity="0.24"
                      strokeWidth="0.24"
                      vectorEffect="non-scaling-stroke"
                      strokeDasharray="4 6"
                    />
                  );
                })}

                {/* Luminous continuously drawn solid lines */}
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

                {/* Comet tail during beacon-to-constellation star flight */}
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

              {/* 5 Cassiopeia Star Nodes — Static centered wrappers, ZERO position-class swaps! */}
              {CASSIOPEIA_STARS.map((star, idx) => {
                const m = starMetrics[idx];
                const warm = Boolean(star.isNorthStar);
                const bloomScale = 0.45 + m.litLevel * 0.48 + m.highlightLevel * 0.38;
                const bloomOpacity = 0.25 + m.litLevel * 0.55 + m.highlightLevel * 0.2;
                const coreScale = 0.72 + m.litLevel * 0.28 + m.highlightLevel * 0.28;

                return (
                  <button
                    key={star.id}
                    type="button"
                    onClick={() => handleStarClick(idx)}
                    style={{ left: `${star.x}%`, top: `${star.y}%` }}
                    aria-label={`${star.starName}: ${star.title}`}
                    className="group absolute -translate-x-1/2 -translate-y-1/2 p-4 focus:outline-none"
                  >
                    {/* Centered bloom anchor (never changes translate!) */}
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

                    {/* Arrival impact shockwave flare */}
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

                    {/* Crisp star core — zero class toggles so zero flicker */}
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
                            ? `0 0 ${12 + m.highlightLevel * 12}px rgba(242,118,27,${
                                0.35 + m.litLevel * 0.55
                              })`
                            : `0 0 ${12 + m.highlightLevel * 12}px rgba(143,176,255,${
                                0.3 + m.litLevel * 0.55
                              })`,
                        }}
                      />
                    </span>

                    {/* Star Label */}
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
                        opacity: 0.38 + m.litLevel * 0.48 + m.highlightLevel * 0.14,
                      }}
                    >
                      {star.shortLabel}
                    </span>
                  </button>
                );
              })}

              {/* Flying Star Orbs (Detaching from Callout & Arcing into Cassiopeia!) */}
              {CASSIOPEIA_STARS.map((star, idx) => {
                const m = starMetrics[idx];
                if (!m.isFlying) return null;
                const warm = Boolean(star.isNorthStar);
                const orbOpacity =
                  Math.sin(clamp(m.flightT) * Math.PI * 0.92 + 0.08);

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

            {/* STAGES 1–5 FLOATING CALLOUTS (Every star moves IN, drifts, and moves OUT smoothly!) */}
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
                        ? "md:ml-auto md:max-w-lg md:flex-row-reverse md:text-right"
                        : "md:mr-auto md:max-w-lg"
                    }`}
                  >
                    {/* Callout Beacon Star + Hairline (launches into sky when flight starts!) */}
                    <div
                      className="mt-2.5 hidden shrink-0 items-center md:flex"
                      style={{
                        opacity: beaconVisible ? 1 : 0,
                      }}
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

                    <div className="space-y-2">
                      <div
                        className={`inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider ${
                          warm ? "text-[#FFB27A]" : "text-[#8FB0FF]"
                        }`}
                      >
                        {renderStarIcon(star.icon, warm)}
                        <span>{star.subtitle}</span>
                      </div>
                      <h2 className="text-2xl font-bold tracking-[-0.025em] text-[#F4F7FF] sm:text-3xl">
                        {star.title}
                      </h2>
                      <p className="text-sm leading-relaxed text-[#AEB9D2] sm:text-base">
                        {star.description}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}

            {/* STAGE 6: DOCKED EXPLORER PANEL (Slides in smoothly on the right on lg+, bottom on mobile) */}
            {dockT > 0.01 && (
              <div
                className="tour-explorer-panel absolute inset-x-4 bottom-6 z-20 lg:inset-y-0 lg:left-auto lg:right-8 lg:flex lg:flex-col lg:justify-center"
                style={{
                  opacity: dockT,
                  transform: `translate3d(${(1 - dockT) * 44}px, 0, 0)`,
                  pointerEvents: dockT < 0.35 ? "none" : "auto",
                }}
              >
                <div className="mb-3 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#8FB0FF]">
                  <span>5 Bintang Cassiopeia</span>
                  <button
                    type="button"
                    onClick={scrollToCapabilities}
                    className="inline-flex items-center gap-1 font-medium normal-case text-[#AEB9D2] hover:text-[#F4F7FF]"
                  >
                    Detail aturan
                    <ChevronDown className="h-3.5 w-3.5 text-[#8FB0FF]" />
                  </button>
                </div>

                <ul className="space-y-2">
                  {CASSIOPEIA_STARS.map((star, idx) => {
                    const active = dockSelectedIdx === idx;
                    return (
                      <li key={star.id}>
                        <button
                          type="button"
                          onClick={() => setDockSelectedIdx(idx)}
                          data-active={active}
                          className={`fansky-rail w-full px-4 py-3 text-left transition-colors ${
                            star.isNorthStar ? "fansky-rail-warm" : ""
                          } ${
                            active
                              ? "bg-[#0D1326]/75"
                              : "bg-transparent hover:bg-white/[0.025]"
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

                <div className="mt-5 flex flex-wrap items-center gap-3 pl-4">
                  <Link
                    href="/leaderboard"
                    className="inline-flex items-center gap-1.5 rounded-[17.5px] bg-[#F2761B] px-5 py-2 text-xs font-semibold text-[#070B18] transition-colors hover:bg-[#ff852d]"
                  >
                    <Flame className="h-3.5 w-3.5" />
                    Buka Season Leaderboard
                  </Link>
                  <Link
                    href="/"
                    className="inline-flex items-center gap-1.5 rounded-[17.5px] border border-white/25 px-5 py-2 text-xs font-semibold text-[#F4F7FF] hover:border-[#8FB0FF]/60"
                  >
                    Active Edition
                  </Link>
                </div>
              </div>
            )}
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
