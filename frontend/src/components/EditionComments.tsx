"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Loader2,
  MessageSquare,
  Send,
  Trash2,
} from "lucide-react";
import { Avatar } from "@/components/Avatar";
import { useAuth } from "@/context/AuthContext";
import { useLocale } from "@/context/LocaleContext";
import { api, ApiError } from "@/lib/api";
import type { EditionCommentEntry } from "@/types/dti";

interface EditionCommentsProps {
  editionId: number;
}

function formatCommentTime(iso: string | null, isId: boolean): string {
  if (!iso) return "";
  const date = new Date(iso);
  return date.toLocaleString(isId ? "id-ID" : "en-US", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function EditionComments({ editionId }: EditionCommentsProps) {
  const { user } = useAuth();
  const { isId, t } = useLocale();
  const [comments, setComments] = useState<EditionCommentEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [body, setBody] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const blacklistLevel = user?.blacklist?.level ?? null;
  const isCommentBlocked =
    blacklistLevel === "comment_blocked" ||
    blacklistLevel === "interaction_blocked" ||
    blacklistLevel === "full_ban";

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await api.comments.list(editionId);
        if (active) {
          setComments(res.comments);
          setError(null);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof ApiError
              ? err.message
              : t(
                  "Failed to load edition comments.",
                  "Gagal memuat komentar edisi."
                )
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [editionId, user?.id, t]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = body.trim();
    if (!trimmed || submitting) return;

    setSubmitting(true);
    setError(null);
    try {
      const res = await api.comments.create(editionId, trimmed);
      setComments((prev) => [res.comment, ...prev]);
      setBody("");
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : t("Failed to post comment.", "Gagal mengirim komentar.")
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (commentId: number) => {
    setDeletingId(commentId);
    setError(null);
    try {
      await api.comments.remove(editionId, commentId);
      setComments((prev) => prev.filter((item) => item.id !== commentId));
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : t("Failed to delete comment.", "Gagal menghapus komentar.")
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section className="space-y-5 border-t border-white/[0.08] pt-8">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <MessageSquare className="h-5 w-5 text-[#8FB0FF]" />
          <h2 className="text-lg font-bold tracking-[-0.02em] text-[#F4F7FF]">
            {t("Edition Discussion", "Diskusi Edisi")}
            <span className="ml-2 font-mono text-sm font-normal text-[#AEB9D2]">
              ({comments.length})
            </span>
          </h2>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          {error}
        </div>
      )}

      {/* Composer */}
      {!user ? (
        <div className="fansky-rail flex flex-wrap items-center justify-between gap-3 bg-[#0D1326]/55 px-4 py-3.5 text-sm text-[#AEB9D2]">
          <span>
            {t(
              "Sign in to join the discussion on this edition.",
              "Masuk untuk ikut berdiskusi di edisi ini."
            )}
          </span>
          <Link
            href="/login"
            className="rounded-full bg-[#5D87FF] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#7196ff]"
          >
            Sign In
          </Link>
        </div>
      ) : isCommentBlocked ? (
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <span>
              {t(
                "Your account is restricted from posting comments.",
                "Akun kamu dibatasi dari menulis komentar."
              )}
            </span>
            {user.blacklist?.reason && (
              <span className="block text-xs text-rose-200/80">
                {t("Reason", "Alasan")}: {user.blacklist.reason}
              </span>
            )}
          </div>
        </div>
      ) : !user.is_verified ? (
        <div className="fansky-rail flex flex-wrap items-center justify-between gap-3 bg-[#0D1326]/55 px-4 py-3.5 text-sm text-[#FFB27A]">
          <span>
            {t(
              "Verify your email first to post comments.",
              "Verifikasi email terlebih dahulu untuk berkomentar."
            )}
          </span>
          <Link
            href="/verify-email"
            className="rounded-full border border-[#F2761B]/45 bg-[#F2761B]/15 px-3.5 py-1 text-xs font-semibold text-[#FFB27A] hover:bg-[#F2761B]/25"
          >
            {t("Verify", "Verifikasi")}
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3">
          <textarea
            rows={3}
            maxLength={1000}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                void handleSubmit(e);
              }
            }}
            placeholder={t(
              "Write a comment, appreciation, or note about this edition...",
              "Tulis komentar, apresiasi, atau diskusi tentang edisi ini..."
            )}
            className="w-full rounded-2xl border border-white/12 bg-[#0D1326]/80 px-4 py-3 text-sm text-[#F4F7FF] placeholder-[#AEB9D2]/50 focus:border-[#8FB0FF]/60 focus:outline-none"
          />
          <div className="flex items-center justify-between gap-3">
            <span className="font-mono text-[11px] text-[#AEB9D2]/70">
              {body.trim().length}/1000 ·{" "}
              {t("Ctrl+Enter to send", "Ctrl+Enter untuk kirim")}
            </span>
            <button
              type="submit"
              disabled={submitting || body.trim().length === 0}
              className="inline-flex items-center gap-2 rounded-[17.5px] bg-[#5D87FF] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#7196ff] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {submitting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
              {t("Post", "Kirim")}
            </button>
          </div>
        </form>
      )}

      {/* Comment Thread */}
      {loading ? (
        <div className="flex items-center gap-2 py-6 text-sm text-[#AEB9D2]">
          <Loader2 className="h-4 w-4 animate-spin text-[#8FB0FF]" />
          {t("Loading comments...", "Memuat komentar...")}
        </div>
      ) : comments.length === 0 ? (
        <div className="fansky-rail bg-[#0D1326]/40 px-5 py-8 text-sm text-[#AEB9D2]">
          {t(
            "No comments on this edition yet.",
            "Belum ada komentar di edisi ini."
          )}
        </div>
      ) : (
        <div className="space-y-2.5">
          {comments.map((comment) => (
            <article
              key={comment.id}
              className="fansky-rail bg-[#0D1326]/50 px-4 py-3.5 transition-colors hover:bg-[#0D1326]/80"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <Avatar
                    src={comment.author.avatar_url}
                    name={comment.author.name}
                    size="sm"
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="truncate text-sm font-semibold text-[#F4F7FF]">
                        {comment.author.name}
                      </span>
                      {comment.author.role === "superadmin" ? (
                        <span className="rounded-full border border-[#F2761B]/40 bg-[#F2761B]/15 px-1.5 py-0.5 text-[9px] font-semibold uppercase text-[#FFB27A]">
                          Superadmin
                        </span>
                      ) : comment.author.role === "admin" ? (
                        <span className="rounded-full border border-[#8FB0FF]/35 bg-[#5D87FF]/15 px-1.5 py-0.5 text-[9px] font-semibold uppercase text-[#8FB0FF]">
                          Admin
                        </span>
                      ) : null}
                      <span className="font-mono text-[10px] text-[#AEB9D2]/65">
                        · {formatCommentTime(comment.created_at, isId)}
                      </span>
                    </div>
                  </div>
                </div>

                {comment.can_delete && (
                  <button
                    type="button"
                    disabled={deletingId === comment.id}
                    onClick={() => void handleDelete(comment.id)}
                    title={t("Delete comment", "Hapus komentar")}
                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[#AEB9D2]/70 transition-colors hover:bg-rose-500/15 hover:text-rose-200 disabled:opacity-45"
                  >
                    {deletingId === comment.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="h-3.5 w-3.5" />
                    )}
                  </button>
                )}
              </div>

              <p className="mt-2 whitespace-pre-line pl-9 text-sm leading-relaxed text-[#AEB9D2]">
                {comment.body}
              </p>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
