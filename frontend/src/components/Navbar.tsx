"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AlertTriangle,
  Archive,
  Globe,
  LogOut,
  Shield,
  Trophy,
} from "lucide-react";
import { Avatar } from "@/components/Avatar";
import { useAuth } from "@/context/AuthContext";
import { useLocale } from "@/context/LocaleContext";
import { isAdminRole } from "@/lib/api";

export function Navbar() {
  const pathname = usePathname();
  const { user, loading, logout } = useAuth();
  const { locale, toggleLocale, t } = useLocale();
  const isAdmin = isAdminRole(user);

  const navLinkClass = (active: boolean) =>
    `px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
      active
        ? "bg-[#5D87FF]/15 text-[#F4F7FF] ring-1 ring-[#8FB0FF]/30"
        : "text-[#AEB9D2] hover:text-[#F4F7FF] hover:bg-white/[0.05]"
    }`;

  const mobileLinkClass = (active: boolean) =>
    `rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
      active
        ? "bg-[#5D87FF]/15 text-[#F4F7FF] ring-1 ring-[#8FB0FF]/30"
        : "text-[#AEB9D2] hover:text-[#F4F7FF]"
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-[#1F2430] bg-[#080A12]/88 backdrop-blur-md">
      <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex shrink-0 items-center gap-6">
          <Link href="/" className="group flex shrink-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-white/15 bg-[#0D1326] transition-colors group-hover:border-[#8FB0FF]/50">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/brand-icon.png"
                alt="INARI DTI Icon"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="whitespace-nowrap leading-tight">
              <div className="text-sm font-bold tracking-[-0.02em] text-[#F4F7FF]">
                INARI <span className="text-[#8FB0FF]">DTI</span>
              </div>
              <div className="hidden text-[11px] font-medium text-[#AEB9D2] sm:block">
                {t("Illustration Div · IPB", "Divisi Gambar · IPB")}
              </div>
            </div>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            <Link
              href="/active"
              className={navLinkClass(pathname.startsWith("/active"))}
            >
              {t("Active Edition", "Edisi Aktif")}
            </Link>
            <Link
              href="/leaderboard"
              className={navLinkClass(pathname.startsWith("/leaderboard"))}
            >
              <span className="inline-flex items-center gap-1.5">
                <Trophy className="h-3.5 w-3.5 text-[#FFB27A]" />
                Leaderboard
              </span>
            </Link>
            <Link
              href="/archive"
              className={navLinkClass(pathname.startsWith("/archive"))}
            >
              <span className="inline-flex items-center gap-1.5">
                <Archive className="h-3.5 w-3.5" />
                {t("Archive", "Arsip")}
              </span>
            </Link>
            {isAdmin && (
              <Link
                href="/admin"
                className={navLinkClass(pathname.startsWith("/admin"))}
              >
                <span className="inline-flex items-center gap-1.5">
                  <Shield className="h-3.5 w-3.5" />
                  Admin
                </span>
              </Link>
            )}
          </nav>
        </div>

        <div className="flex min-w-0 items-center gap-2">
          {/* EN / ID Language Toggle */}
          <button
            type="button"
            onClick={toggleLocale}
            title={t("Switch language to Indonesian", "Ganti bahasa ke Inggris")}
            aria-label={t("Switch language to Indonesian", "Ganti bahasa ke Inggris")}
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-white/12 bg-[#0D1326] px-2.5 text-xs font-semibold text-[#AEB9D2] transition-colors hover:border-[#8FB0FF]/50 hover:text-[#F4F7FF]"
          >
            <Globe className="h-3.5 w-3.5 text-[#8FB0FF]" />
            <span className="font-mono uppercase">{locale}</span>
          </button>

          {loading ? (
            <div className="h-8 w-24 animate-pulse rounded-full bg-white/5" />
          ) : user ? (
            <>
              {!user.is_verified && (
                <Link
                  href="/verify-email"
                  className="hidden shrink-0 items-center gap-1.5 rounded-full border border-[#F2761B]/40 bg-[#F2761B]/12 px-3 py-1.5 text-xs font-medium text-[#FFB27A] hover:bg-[#F2761B]/20 lg:inline-flex"
                >
                  <AlertTriangle className="h-3.5 w-3.5" />
                  {t("Verify Email", "Verifikasi Email")}
                </Link>
              )}

              <Link
                href="/profile"
                title={t("Profile Settings", "Pengaturan Profil")}
                className={`flex min-w-0 items-center gap-2 rounded-full border py-1 pl-1.5 pr-3 transition-colors ${
                  pathname.startsWith("/profile")
                    ? "border-[#8FB0FF]/50 bg-[#5D87FF]/15"
                    : "border-white/10 bg-[#0D1326] hover:border-[#8FB0FF]/35"
                }`}
              >
                <Avatar src={user.avatar_url} name={user.name} size="xs" />
                <span className="max-w-[72px] truncate text-xs font-semibold text-[#F4F7FF] sm:max-w-[140px]">
                  {user.name}
                </span>
                {user.is_superadmin ? (
                  <span className="shrink-0 rounded-full border border-[#F2761B]/40 bg-[#F2761B]/15 px-1.5 py-0.5 text-[9px] font-semibold uppercase text-[#FFB27A] sm:text-[10px]">
                    Superadmin
                  </span>
                ) : user.role === "admin" ? (
                  <span className="shrink-0 rounded-full border border-[#8FB0FF]/35 bg-[#5D87FF]/15 px-1.5 py-0.5 text-[9px] font-semibold uppercase text-[#8FB0FF] sm:text-[10px]">
                    Admin
                  </span>
                ) : null}
              </Link>

              <button
                type="button"
                onClick={() => void logout()}
                title={t("Log out", "Keluar")}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/10 bg-[#0D1326] text-[#AEB9D2] transition-colors hover:border-[#8FB0FF]/40 hover:text-[#F4F7FF]"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </>
          ) : (
            <div className="flex shrink-0 items-center gap-2">
              <Link
                href="/login"
                className="rounded-full px-3 py-1.5 text-sm font-medium text-[#AEB9D2] transition-colors hover:text-[#F4F7FF]"
              >
                {t("Sign In", "Masuk")}
              </Link>
              <Link
                href="/register"
                className="rounded-full bg-[#5D87FF] px-4 py-1.5 text-sm font-semibold text-white transition-colors hover:bg-[#7196ff]"
              >
                {t("Join GA", "Daftar GA")}
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Nav */}
      <div className="no-scrollbar flex items-center gap-1 overflow-x-auto border-t border-[#1F2430] px-3 py-1.5 md:hidden">
        <Link href="/" className={mobileLinkClass(pathname === "/")}>
          {t("Home", "Beranda")}
        </Link>
        <Link
          href="/active"
          className={mobileLinkClass(pathname.startsWith("/active"))}
        >
          {t("Active", "Aktif")}
        </Link>
        <Link
          href="/leaderboard"
          className={mobileLinkClass(pathname.startsWith("/leaderboard"))}
        >
          Leaderboard
        </Link>
        <Link
          href="/archive"
          className={mobileLinkClass(pathname.startsWith("/archive"))}
        >
          {t("Archive", "Arsip")}
        </Link>
        {isAdmin && (
          <Link
            href="/admin"
            className={mobileLinkClass(pathname.startsWith("/admin"))}
          >
            Admin
          </Link>
        )}
        {user && !user.is_verified && (
          <Link
            href="/verify-email"
            className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-full border border-[#F2761B]/40 bg-[#F2761B]/12 px-2 py-1 text-[11px] text-[#FFB27A]"
          >
            <AlertTriangle className="h-3 w-3" />
            {t("Verify", "Verifikasi")}
          </Link>
        )}
      </div>
    </header>
  );
}
