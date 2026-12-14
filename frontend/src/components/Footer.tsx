import Link from "next/link";
import { Compass, Layers, Shield, Sparkles, Trophy } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-[#1F2430] bg-[#080A12] py-12 text-sm text-[#AEB9D2]">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 sm:px-6 md:grid-cols-3">
        <div className="space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 overflow-hidden rounded-lg border border-white/15 bg-[#0D1326]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/brand-icon.png"
                alt="INARI DTI"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="font-bold tracking-[-0.02em] text-[#F4F7FF]">
              INARI <span className="text-[#8FB0FF]">DTI</span>
            </div>
          </div>
          <p className="max-w-xs text-xs leading-relaxed text-[#AEB9D2]">
            Platform Draw to Impress untuk Divisi Gambar (GA) UKM Inari IPB
            University — lossless showcase, blind voting, dan musim peringkat.
          </p>
        </div>

        <div className="space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-[#8FB0FF]">
            Navigasi
          </div>
          <ul className="space-y-2 text-xs">
            <li>
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 transition-colors hover:text-[#F4F7FF]"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#F2761B]" />
                Active Edition
              </Link>
            </li>
            <li>
              <Link
                href="/leaderboard"
                className="inline-flex items-center gap-1.5 transition-colors hover:text-[#F4F7FF]"
              >
                <Trophy className="h-3.5 w-3.5 text-[#FFB27A]" />
                Season Leaderboard
              </Link>
            </li>
            <li>
              <Link
                href="/archive"
                className="inline-flex items-center gap-1.5 transition-colors hover:text-[#F4F7FF]"
              >
                <Layers className="h-3.5 w-3.5 text-[#8FB0FF]" />
                Editions Archive
              </Link>
            </li>
            <li>
              <Link
                href="/tour"
                className="inline-flex items-center gap-1.5 transition-colors hover:text-[#F4F7FF]"
              >
                <Compass className="h-3.5 w-3.5 text-[#5D87FF]" />
                How DTI Works (Tour)
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-[#8FB0FF]">
            Skor & Aturan
          </div>
          <p className="text-xs leading-relaxed text-[#AEB9D2]">
            Placement points dihitung dari edisi berstatus selesai: Juara 1 (10),
            Juara 2 (7), Juara 3 (5), Rank 4–6 (3), Partisipan (1).
          </p>
          <div className="inline-flex items-center gap-1.5 text-[11px] text-[#AEB9D2]/80">
            <Shield className="h-3.5 w-3.5 text-[#5D87FF]" />
            Original lossless files preserved
          </div>
        </div>
      </div>
    </footer>
  );
}
