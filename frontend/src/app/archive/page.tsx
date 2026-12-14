"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowUpRight,
  Calendar,
  Download,
  Loader2,
  Lock,
} from "lucide-react";
import { StatusBadge } from "@/components/StatusBadge";
import { useAuth } from "@/context/AuthContext";
import { useLocale } from "@/context/LocaleContext";
import { api, ApiError } from "@/lib/api";
import type { DtiEdition } from "@/types/dti";

export default function ArchivePage() {
  const { user } = useAuth();
  const { locale, t } = useLocale();
  const [editions, setEditions] = useState<DtiEdition[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await api.editions.list();
        if (active) {
          setError(null);
          setEditions(res.editions);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof ApiError
              ? err.message
              : "Gagal memuat daftar arsip edisi."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [user?.id]);

  const handleDownloadAll = async (edition: DtiEdition) => {
    setDownloadingId(edition.id);
    setError(null);
    try {
      await api.editions.downloadAll(
        edition.id,
        `${edition.slug}-submissions.zip`
      );
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Gagal mengunduh arsip gambar edisi."
      );
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-12 sm:px-6">
      <div className="cosmos-starfield space-y-2 border-b border-white/[0.08] pb-8">
        <h1 className="text-3xl font-bold tracking-[-0.03em] text-[#F4F7FF] sm:text-4xl">
          {t("Editions Archive", "Arsip Edisi")}
        </h1>
        <p className="max-w-xl text-sm text-[#AEB9D2] sm:text-base">
          {t(
            "Past DTI editions, Hall of Fame results, and lossless ZIP downloads.",
            "Riwayat edisi DTI, Hall of Fame, dan arsip ZIP karya per edisi."
          )}
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-400/25 bg-rose-500/10 p-4 text-sm text-rose-200">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex items-center gap-2.5 py-12 text-sm text-[#AEB9D2]">
          <Loader2 className="h-4 w-4 animate-spin text-[#8FB0FF]" />
          {t("Loading archive...", "Memuat arsip edisi...")}
        </div>
      ) : editions.length === 0 ? (
        <div className="fansky-rail bg-[#0D1326]/55 p-10 text-center text-sm text-[#AEB9D2]">
          {t("No published editions yet.", "Belum ada edisi DTI yang dipublikasikan.")}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {editions.map((edition) => {
            const isLocked = Boolean(edition.submissions_locked);
            const canDownloadAll =
              edition.visible_submissions_count > 0 && !isLocked;

            return (
              <div
                key={edition.id}
                className="fansky-rail flex flex-col justify-between bg-[#0D1326]/50 p-6 transition-colors hover:bg-[#0D1326]/85"
              >
                <Link
                  href={`/editions/${edition.slug}`}
                  className="group block space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <StatusBadge status={edition.status} />
                    <ArrowUpRight className="h-4 w-4 text-[#AEB9D2] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#8FB0FF]" />
                  </div>

                  <h2 className="text-xl font-bold tracking-[-0.02em] text-[#F4F7FF] group-hover:text-[#8FB0FF]">
                    {edition.title}
                  </h2>
                  <p className="line-clamp-3 text-sm leading-relaxed text-[#AEB9D2]">
                    {edition.prompt}
                  </p>
                </Link>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] pt-4">
                  <div className="flex flex-wrap items-center gap-3 font-mono text-xs text-[#AEB9D2]">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-[#8FB0FF]" />
                      {new Date(edition.voting_deadline).toLocaleDateString(
                        locale === "id" ? "id-ID" : "en-US",
                        {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        }
                      )}
                    </span>
                    <span>
                      · {edition.visible_submissions_count}{" "}
                      {t("entries", "karya")}
                    </span>
                    {typeof edition.comments_count === "number" && (
                      <span>
                        · {edition.comments_count}{" "}
                        {t("comments", "komentar")}
                      </span>
                    )}
                  </div>

                  {canDownloadAll ? (
                    <button
                      type="button"
                      disabled={downloadingId === edition.id}
                      onClick={() => void handleDownloadAll(edition)}
                      className="inline-flex items-center gap-1.5 rounded-[17.5px] border border-white/15 bg-[#070B18] px-3.5 py-1.5 text-xs font-semibold text-[#F4F7FF] transition-colors hover:border-[#8FB0FF]/50 disabled:opacity-50"
                    >
                      {downloadingId === edition.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Download className="h-3.5 w-3.5 text-[#8FB0FF]" />
                      )}
                      Download All (.zip)
                    </button>
                  ) : isLocked && edition.visible_submissions_count > 0 ? (
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#AEB9D2]">
                      <Lock className="h-3 w-3" />
                      {t("Locked until deadline", "Terkunci hingga tenggat")}
                    </span>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
