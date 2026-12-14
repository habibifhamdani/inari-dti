"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, LogIn } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useLocale } from "@/context/LocaleContext";
import { ApiError } from "@/lib/api";

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const { t } = useLocale();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const user = await login(email, password);
      if (!user.is_verified) {
        router.push("/verify-email");
      } else {
        router.push("/active");
      }
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : t("Failed to sign in.", "Gagal masuk ke akun.")
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="cosmos-starfield mx-auto flex min-h-[calc(100vh-5rem)] max-w-md items-center px-4 py-12">
      <div className="w-full rounded-3xl border border-white/12 bg-[#0D1326]/90 p-7 backdrop-blur-md">
        <div className="space-y-1.5">
          <div className="text-xs font-bold uppercase tracking-wider text-[#8FB0FF]">
            {t("INARI DTI · Illustration Division", "INARI DTI · Divisi Gambar")}
          </div>
          <h1 className="text-2xl font-bold tracking-[-0.02em] text-[#F4F7FF]">
            Sign In
          </h1>
          <p className="text-sm text-[#AEB9D2]">
            {t(
              "Sign in with your UKM Inari Illustration Division account.",
              "Masuk menggunakan akun anggota Divisi Gambar UKM Inari."
            )}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {error && (
            <div className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[#AEB9D2]">
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t("name@apps.ipb.ac.id", "nama@apps.ipb.ac.id")}
              className="w-full rounded-xl border border-white/12 bg-[#070B18] px-3.5 py-2.5 text-sm text-[#F4F7FF] placeholder-[#AEB9D2]/45 focus:border-[#8FB0FF]/60 focus:outline-none"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-medium text-[#AEB9D2]">
                Password
              </label>
              <Link
                href="/forgot-password"
                className="text-xs text-[#8FB0FF] hover:underline"
              >
                {t("Forgot password?", "Lupa password?")}
              </Link>
            </div>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-white/12 bg-[#070B18] px-3.5 py-2.5 text-sm text-[#F4F7FF] placeholder-[#AEB9D2]/45 focus:border-[#8FB0FF]/60 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-[17.5px] bg-[#5D87FF] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#7196ff] disabled:opacity-50"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <LogIn className="h-4 w-4" />
            )}
            Sign In
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-[#AEB9D2]">
          {t("Don't have an account?", "Belum punya akun?")}{" "}
          <Link href="/register" className="font-semibold text-[#FFB27A] hover:underline">
            {t("Register as GA Member", "Daftar Anggota GA")}
          </Link>
        </p>
      </div>
    </div>
  );
}
