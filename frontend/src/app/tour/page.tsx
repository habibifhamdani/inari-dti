"use client";

import Link from "next/link";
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

interface ConstellationStep {
  id: number;
  shortLabel: string;
  title: string;
  subtitle: string;
  description: string;
  x: number;
  y: number;
  isNorthStar?: boolean;
  icon: "sparkles" | "lock" | "layers" | "vote" | "trophy" | "flame";
}

const TOUR_STEPS: ConstellationStep[] = [
  {
    id: 0,
    shortLabel: "Prompt & Ref",
    title: "1. Tema & Visual Referensi Bulanan",
    subtitle: "Mulai dari satu brief bersama",
    description:
      "Setiap edisi Draw to Impress dibuka oleh pengurus GA dengan prompt tematik, batas waktu pengumpulan, dan visual referensi opsional yang bisa di-zoom.",
    x: 14,
    y: 34,
    icon: "sparkles",
  },
  {
    id: 1,
    shortLabel: "Blind Vault",
    title: "2. Upload Lossless & Brankas Terkunci",
    subtitle: "Bebas bias sebelum deadline",
    description:
      "Unggah karya PNG, JPG, atau WEBP beresolusi penuh (bisa diperbarui sebelum tutup). Selama fase submit, galeri dikunci dan mendukung mode Anonim.",
    x: 31,
    y: 26,
    icon: "lock",
  },
  {
    id: 2,
    shortLabel: "Poll +3 Hari",
    title: "3. Extension Poll Otomatis (< 5 Karya)",
    subtitle: "Keputusan bersama peserta",
    description:
      "Jika saat tenggat karya yang masuk belum mencapai 5, sistem otomatis membuka voting 24 jam: lanjut ke voting atau perpanjang deadline +3 hari.",
    x: 42,
    y: 44,
    icon: "layers",
  },
  {
    id: 3,
    shortLabel: "5-Tier Vote",
    title: "4. Tiered Voting: Netherite hingga Copper",
    subtitle: "Beri bobot sesuai apresiasimu",
    description:
      "Saat fase voting dibuka, alokasikan 1 sampai 5 slot tier (5, 4, 3, 2, dan 1 poin) ke karya favorit melalui Voting Dock. Kamu tidak bisa memilih karyamu sendiri.",
    x: 58,
    y: 52,
    icon: "vote",
  },
  {
    id: 4,
    shortLabel: "Hall of Fame",
    title: "5. Pengungkapan & Podium Pemenang",
    subtitle: "Penghargaan & arsip lossless",
    description:
      "Begitu voting selesai, nama artist anonim terungkap. Top 3 Winners dan Honorable Mentions (Rank 4–6) dipajang lengkap beserta arsip ZIP beresolusi penuh.",
    x: 74,
    y: 42,
    icon: "trophy",
  },
  {
    id: 5,
    shortLabel: "Leaderboard",
    title: "6. Akumulasi Poin Season Leaderboard",
    subtitle: "Placement points yang adil lintas edisi",
    description:
      "Setiap edisi selesai menambah poin musim (Juara 1: +10, Juara 2: +7, Juara 3: +5, Rank 4–6: +3, Partisipan: +1) dan tercatat di papan peringkat Divisi Gambar.",
    x: 86,
    y: 22,
    isNorthStar: true,
    icon: "flame",
  },
];

function renderStepIcon(icon: ConstellationStep["icon"], isNorthStar?: boolean) {
  const cls = `h-4 w-4 ${isNorthStar ? "text-[#FFB27A]" : "text-[#8FB0FF]"}`;
  switch (icon) {
    case "sparkles":
      return <Sparkles className={cls} />;
    case "lock":
      return <Lock className={cls} />;
    case "layers":
      return <Layers className={cls} />;
    case "vote":
      return <Vote className={cls} />;
    case "trophy":
      return <Trophy className={cls} />;
    case "flame":
      return <Flame className={cls} />;
  }
}

export default function TourPage() {
  const [activeIndex, setActiveIndex] = useState(0);
  const manualLockedRef = useRef(false);
  const lockTimerRef = useRef<number | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let rafId = 0;

    const handleScroll = () => {
      if (manualLockedRef.current) return;
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const el = stageRef.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
        const progress = Math.min(1, Math.max(0, -rect.top / scrollable));
        const nextIdx = Math.min(
          TOUR_STEPS.length - 1,
          Math.floor(progress * TOUR_STEPS.length)
        );
        setActiveIndex(nextIdx);
      });
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      cancelAnimationFrame(rafId);
      if (lockTimerRef.current !== null) {
        window.clearTimeout(lockTimerRef.current);
      }
    };
  }, []);

  const handleSelectStep = (idx: number) => {
    manualLockedRef.current = true;
    if (lockTimerRef.current !== null) {
      window.clearTimeout(lockTimerRef.current);
    }
    lockTimerRef.current = window.setTimeout(() => {
      manualLockedRef.current = false;
    }, 900);
    setActiveIndex(idx);
  };

  const scrollToConstellation = () => {
    document
      .getElementById("constellation")
      ?.scrollIntoView({ behavior: "smooth" });
  };

  const currentStep = TOUR_STEPS[activeIndex] ?? TOUR_STEPS[0];

  return (
    <div className="bg-[#070B18] text-[#F4F7FF]">
      {/* Stage 0: Cosmic Hero */}
      <section className="cosmos-starfield relative flex min-h-[calc(100vh-4.5rem)] flex-col items-center justify-center px-4 py-20 text-center sm:px-6">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(93,135,255,0.16),transparent_62%)]" />

        <div className="relative mx-auto max-w-3xl space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#8FB0FF]/30 bg-[#5D87FF]/12 px-4 py-1 text-xs font-semibold text-[#8FB0FF]">
            <Sparkles className="h-3.5 w-3.5 text-[#FFB27A]" />
            Divisi Gambar · UKM Inari IPB University
          </div>

          <h1 className="text-4xl font-bold tracking-[-0.03em] text-[#F4F7FF] sm:text-6xl sm:leading-[1.08]">
            Mulai berkarya.{" "}
            <span className="bg-gradient-to-r from-[#8FB0FF] via-[#F4F7FF] to-[#FFB27A] bg-clip-text text-transparent">
              Raih podium DTI.
            </span>
          </h1>

          <p className="mx-auto max-w-xl text-base leading-relaxed text-[#AEB9D2] sm:text-lg">
            Satu ruang untuk tema bulanan, brankas submission lossless, tiered
            voting rahasia, hingga akumulasi poin Season Leaderboard.
          </p>

          <p className="text-xs font-semibold tracking-wide text-[#F4F7FF]/90">
            Format asli PNG / JPG / WEBP dijaga tanpa kompresi untuk galeri akhir.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3.5 pt-2">
            <button
              type="button"
              onClick={scrollToConstellation}
              className="rounded-[17.5px] bg-[#F4F7FF] px-7 py-3 text-sm font-semibold text-[#070B18] transition-colors hover:bg-white"
            >
              Take the tour
            </button>
            <Link
              href="/"
              className="rounded-[17.5px] border border-white/30 px-7 py-3 text-sm font-semibold text-[#F4F7FF] transition-colors hover:border-[#8FB0FF]/70 hover:bg-[#5D87FF]/10"
            >
              Masuk Active Edition
            </Link>
          </div>
        </div>

        <button
          type="button"
          onClick={scrollToConstellation}
          className="relative mt-16 inline-flex flex-col items-center gap-1.5 text-xs font-medium text-[#AEB9D2] transition-colors hover:text-[#F4F7FF]"
        >
          <span>Lihat konstelasi alur</span>
          <ChevronDown className="h-4 w-4 animate-bounce text-[#8FB0FF]" />
        </button>
      </section>

      {/* Scroll-Driven Interactive Constellation */}
      <section
        id="constellation"
        ref={stageRef}
        className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:min-h-[2200px]"
      >
        <div className="lg:sticky lg:top-24">
          <div className="mb-8 flex flex-col justify-between gap-4 border-b border-white/[0.08] pb-6 sm:flex-row sm:items-end">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[#8FB0FF]">
                Interactive Walkthrough
              </div>
              <h2 className="mt-1 text-2xl font-bold tracking-[-0.025em] text-[#F4F7FF] sm:text-4xl">
                Siklus Konstelasi Draw to Impress
              </h2>
            </div>
            <p className="text-xs text-[#AEB9D2]">
              Scroll halaman atau klik bintang mana saja untuk loncat ke tahapnya.
            </p>
          </div>

          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            {/* Left: Interactive Star Map */}
            <div className="cosmos-starfield relative overflow-hidden rounded-3xl border border-white/10 bg-[#080C1C] p-6 lg:col-span-7">
              <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_22%,rgba(242,118,27,0.12),transparent_42%),radial-gradient(circle_at_25%_35%,rgba(93,135,255,0.14),transparent_55%)]" />

              <div className="relative aspect-[16/10] w-full">
                <svg
                  viewBox="0 0 100 66"
                  className="h-full w-full overflow-visible"
                  aria-hidden="true"
                >
                  {/* Dashed future guides */}
                  {TOUR_STEPS.slice(0, -1).map((step, i) => {
                    const next = TOUR_STEPS[i + 1];
                    return (
                      <line
                        key={`guide-${step.id}`}
                        x1={step.x}
                        y1={step.y}
                        x2={next.x}
                        y2={next.y}
                        stroke="#9EB4FF"
                        strokeOpacity="0.28"
                        strokeWidth="0.35"
                        strokeDasharray="1.2 1.8"
                      />
                    );
                  })}

                  {/* Illuminated solid lines up to activeIndex */}
                  {TOUR_STEPS.slice(0, -1).map((step, i) => {
                    if (i >= activeIndex) return null;
                    const next = TOUR_STEPS[i + 1];
                    return (
                      <line
                        key={`lit-${step.id}`}
                        x1={step.x}
                        y1={step.y}
                        x2={next.x}
                        y2={next.y}
                        stroke={next.isNorthStar ? "#FFB27A" : "#C4D3FF"}
                        strokeWidth="0.55"
                      />
                    );
                  })}
                </svg>

                {/* Interactive Star Nodes */}
                {TOUR_STEPS.map((step, idx) => {
                  const isLit = idx <= activeIndex;
                  const isCurrent = idx === activeIndex;

                  return (
                    <button
                      key={step.id}
                      type="button"
                      onClick={() => handleSelectStep(idx)}
                      style={{ left: `${step.x}%`, top: `${(step.y / 66) * 100}%` }}
                      className="group absolute -translate-x-1/2 -translate-y-1/2 p-2 focus:outline-none"
                      aria-label={step.title}
                    >
                      <span
                        className={`block h-3.5 w-3.5 rounded-full transition-all duration-300 ${
                          step.isNorthStar
                            ? isCurrent || isLit
                              ? "scale-125 bg-[#F2761B] shadow-[0_0_24px_rgba(242,118,27,0.95)]"
                              : "bg-[#FFB27A]/40 group-hover:bg-[#F2761B]"
                            : isCurrent
                            ? "scale-125 bg-[#F4F7FF] shadow-[0_0_22px_rgba(143,176,255,0.95)]"
                            : isLit
                            ? "bg-[#C4D3FF] shadow-[0_0_12px_rgba(143,176,255,0.55)]"
                            : "bg-[#9EB4FF]/35 group-hover:bg-[#8FB0FF]"
                        }`}
                      />
                      <span
                        className={`mt-1.5 block whitespace-nowrap text-[11px] font-semibold transition-colors ${
                          step.isNorthStar
                            ? "text-[#FFB27A]"
                            : isCurrent
                            ? "text-[#8FB0FF]"
                            : isLit
                            ? "text-[#F4F7FF]/90"
                            : "text-[#AEB9D2]/55 group-hover:text-[#AEB9D2]"
                        }`}
                      >
                        {step.shortLabel}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Active Stage Callout */}
              <div
                className={`fansky-rail mt-4 bg-[#070B18]/80 p-5 ${
                  currentStep.isNorthStar ? "fansky-rail-warm" : ""
                }`}
                data-active="true"
              >
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#8FB0FF]">
                  {renderStepIcon(currentStep.icon, currentStep.isNorthStar)}
                  <span className={currentStep.isNorthStar ? "text-[#FFB27A]" : undefined}>
                    {currentStep.subtitle}
                  </span>
                </div>
                <h3 className="mt-1.5 text-lg font-bold text-[#F4F7FF]">
                  {currentStep.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#AEB9D2]">
                  {currentStep.description}
                </p>
              </div>
            </div>

            {/* Right: Fansky-style Left-Rail Feature Explorer */}
            <div className="space-y-2 lg:col-span-5">
              {TOUR_STEPS.map((step, idx) => {
                const active = idx === activeIndex;
                return (
                  <button
                    key={step.id}
                    type="button"
                    onClick={() => handleSelectStep(idx)}
                    data-active={active}
                    className={`fansky-rail w-full px-4 py-3 text-left transition-all ${
                      step.isNorthStar ? "fansky-rail-warm" : ""
                    } ${
                      active
                        ? "bg-[#0D1326]/90"
                        : "bg-transparent hover:bg-[#0D1326]/45"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        {renderStepIcon(step.icon, step.isNorthStar)}
                        <span
                          className={`text-sm font-bold ${
                            step.isNorthStar && active
                              ? "text-[#FFB27A]"
                              : active
                              ? "text-[#F4F7FF]"
                              : "text-[#AEB9D2]"
                          }`}
                        >
                          {step.title}
                        </span>
                      </div>
                    </div>
                    {active && (
                      <p className="mt-1.5 pl-6 text-xs leading-relaxed text-[#AEB9D2]">
                        {step.description}
                      </p>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities / Rules 3-Column Grid (Frameless Left-Rail Style) */}
      <section className="mx-auto max-w-7xl border-t border-white/[0.08] px-4 py-20 sm:px-6">
        <div className="max-w-2xl space-y-3">
          <h2 className="text-3xl font-bold tracking-[-0.025em] text-[#F4F7FF] sm:text-4xl">
            Dibuat khusus untuk alur berkarya GA Inari
          </h2>
          <p className="text-sm leading-relaxed text-[#AEB9D2] sm:text-base">
            Bukan sekadar galeri upload biasa — setiap mekanik menjaga keadilan
            voting, orisinalitas karya, dan konsistensi poin musim.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-10 md:grid-cols-3">
          <div className="space-y-5">
            <h3 className="text-sm font-bold tracking-wide text-[#8FB0FF]">
              Blind Vault & Kualitas
            </h3>
            <ul className="space-y-5">
              <li className="fansky-rail pl-4">
                <h4 className="inline-flex items-center gap-2 text-base font-bold text-[#F4F7FF]">
                  <Sparkles className="h-4 w-4 text-[#8FB0FF]" />
                  Arsip Lossless Asli
                </h4>
                <p className="mt-1 text-sm leading-relaxed text-[#AEB9D2]">
                  Grid memakai WebP ringan, sedangkan Lightbox & tombol Download
                  selalu menyajikan file resolusi asli tanpa re-encode.
                </p>
              </li>
              <li className="fansky-rail pl-4">
                <h4 className="inline-flex items-center gap-2 text-base font-bold text-[#F4F7FF]">
                  <EyeOff className="h-4 w-4 text-[#8FB0FF]" />
                  Mode Anonim & Segel Submit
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
              Musim & Leaderboard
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
                  Podium & Tie-Breaker Transparan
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

      {/* Closing Cosmic Spiral CTA */}
      <section className="relative overflow-hidden border-t border-white/[0.08] px-4 py-28 text-center sm:px-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
        >
          <div className="cosmos-spin-slow h-[420px] w-[420px] rounded-full bg-[conic-gradient(from_0deg,rgba(242,118,27,0.28),rgba(93,135,255,0.2),transparent_65%,rgba(242,118,27,0.22))] blur-2xl" />
        </div>

        <div className="relative mx-auto max-w-2xl space-y-6">
          <h2 className="text-3xl font-bold tracking-[-0.025em] text-[#F4F7FF] sm:text-5xl">
            Siap ikut edisi DTI berikutnya?
          </h2>
          <p className="text-sm text-[#AEB9D2] sm:text-base">
            Buka Active Edition buat lihat prompt yang sedang berjalan, atau cek
            klasemen musim di Season Leaderboard.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3.5 pt-2">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-[17.5px] bg-[#F2761B] px-9 py-3.5 text-base font-semibold text-[#070B18] transition-colors hover:bg-[#ff852d]"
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
