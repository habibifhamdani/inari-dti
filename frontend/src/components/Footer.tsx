"use client";

import Link from "next/link";
import { Compass, Layers, Sparkles, Trophy } from "lucide-react";
import { useLocale } from "@/context/LocaleContext";

export function Footer() {
  const { t } = useLocale();

  return (
    <footer className="border-t border-[#1F2430] bg-[#080A12] py-10 text-sm text-[#AEB9D2]">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 sm:px-6 md:grid-cols-3">
        <div className="space-y-2.5">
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
            {t(
              "Draw to Impress · Illustration Division, UKM Inari IPB.",
              "Draw to Impress · Divisi Gambar UKM Inari IPB."
            )}
          </p>
        </div>

        <div className="space-y-2.5">
          <div className="text-xs font-bold uppercase tracking-wider text-[#8FB0FF]">
            {t("Navigation", "Navigasi")}
          </div>
          <ul className="space-y-1.5 text-xs">
            <li>
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 transition-colors hover:text-[#F4F7FF]"
              >
                <Compass className="h-3.5 w-3.5 text-[#5D87FF]" />
                {t("Home & Tour", "Beranda & Tur")}
              </Link>
            </li>
            <li>
              <Link
                href="/active"
                className="inline-flex items-center gap-1.5 transition-colors hover:text-[#F4F7FF]"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#F2761B]" />
                {t("Active Edition", "Edisi Aktif")}
              </Link>
            </li>
            <li>
              <Link
                href="/leaderboard"
                className="inline-flex items-center gap-1.5 transition-colors hover:text-[#F4F7FF]"
              >
                <Trophy className="h-3.5 w-3.5 text-[#FFB27A]" />
                Leaderboard
              </Link>
            </li>
            <li>
              <Link
                href="/archive"
                className="inline-flex items-center gap-1.5 transition-colors hover:text-[#F4F7FF]"
              >
                <Layers className="h-3.5 w-3.5 text-[#8FB0FF]" />
                {t("Archive", "Arsip")}
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-bold uppercase tracking-wider text-[#8FB0FF]">
            {t("Season Points", "Poin Musim")}
          </div>
          <p className="font-mono text-xs text-[#AEB9D2]">
            {t(
              "1st +10 · 2nd +7 · 3rd +5 · Top 6 +3 · Entry +1",
              "Juara 1 +10 · 2 +7 · 3 +5 · Top 6 +3 · Submit +1"
            )}
          </p>
          <p className="pt-2 text-[11px] text-[#AEB9D2]/55">
            {t(
              "Cassiopeia art: Johan Meuris (Stellarium · Free Art License)",
              "Ilustrasi Cassiopeia: Johan Meuris (Stellarium · Free Art License)"
            )}
          </p>
        </div>
      </div>
    </footer>
  );
}
