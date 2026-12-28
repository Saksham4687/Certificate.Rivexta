"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Lock, Mail, Eye, EyeOff, Loader2, ShieldCheck, ArrowLeft } from "lucide-react";
import { DEFAULT_COMPANY } from "@/lib/constants";

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/admin";
  const safeNext =
    nextPath.startsWith("/admin") && !nextPath.startsWith("//")
      ? nextPath
      : "/admin";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(
    searchParams.get("error") === "unauthorized"
      ? "Your account does not have active administrator access."
      : searchParams.get("error") === "auth_callback_failed"
        ? "Authentication link expired or invalid. Please sign in again."
        : null
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(payload.error || "Invalid email or password.");
        setLoading(false);
        return;
      }

      router.replace(safeNext);
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? `Could not connect to server: ${err.message}`
          : "Unable to reach authentication service."
      );
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium leading-relaxed text-rose-800">
          {error}
        </div>
      )}

      <div>
        <label
          htmlFor="email"
          className="mb-1.5 block text-xs font-bold tracking-wide text-slate-700 uppercase"
        >
          Administrator Email
        </label>
        <div className="relative">
          <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="admin@rivexta.com"
            className="h-11 w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 text-sm text-slate-900 outline-none transition focus:border-[#1E78E0] focus:ring-4 focus:ring-[#1E78E0]/15"
          />
        </div>
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <label
            htmlFor="password"
            className="block text-xs font-bold tracking-wide text-slate-700 uppercase"
          >
            Password
          </label>
          <Link
            href="/admin/forgot-password"
            className="text-xs font-semibold text-[#1E78E0] hover:underline"
          >
            Forgot password?
          </Link>
        </div>
        <div className="relative">
          <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            id="password"
            type={showPassword ? "text" : "password"}
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            className="h-11 w-full rounded-xl border border-slate-300 bg-white pl-10 pr-10 text-sm text-slate-900 outline-none transition focus:border-[#1E78E0] focus:ring-4 focus:ring-[#1E78E0]/15"
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#062957] text-sm font-bold text-white shadow-sm transition hover:bg-[#0B3466] disabled:opacity-60"
      >
        {loading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Signing in...
          </>
        ) : (
          "Sign In to Dashboard"
        )}
      </button>
    </form>
  );
}

export default function AdminLoginPage() {
  return (
    <div className="grid min-h-screen lg:grid-cols-12">
      {/* Left branding panel */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-[#062957] p-12 text-white lg:col-span-5 lg:flex">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#1E78E0]/25 blur-3xl" />
        <div className="pointer-events-none absolute -left-20 bottom-0 h-80 w-80 rounded-full bg-[#C9A23A]/20 blur-3xl" />

        <div className="relative flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white p-2 shadow-lg">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/branding/rivexta-logo.png"
              alt="Rivexta Logo"
              className="h-full w-full object-contain"
            />
          </div>
          <div>
            <div className="text-base font-extrabold tracking-wide">
              RIVEXTA TECHNOLOGIES LLP
            </div>
            <div className="text-xs text-sky-200">{DEFAULT_COMPANY.tagline}</div>
          </div>
        </div>

        <div className="relative">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#E8CB6D]/30 bg-[#C9A23A]/15 px-3.5 py-1 text-[11px] font-bold tracking-wider text-[#E8CB6D] uppercase">
            <ShieldCheck className="h-3.5 w-3.5" />
            Internal Admin Portal
          </div>
          <h1 className="font-display mt-5 text-3xl font-bold leading-tight">
            Smart Certificate Management & Verification
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-sky-100/85">
            Generate individual and bulk A4 landscape certificates, manage
            Bronze, Silver, Gold & Platinum achievement ranks, and monitor live
            QR authenticity checks from one secure dashboard.
          </p>
        </div>

        <div className="relative text-xs text-sky-200/70">
          Authorized administrators only · Powered by Supabase Auth & RLS
        </div>
      </div>

      {/* Right login card */}
      <div className="flex flex-col items-center justify-center bg-[#F6F8FB] p-6 sm:p-10 lg:col-span-7">
        <div className="w-full max-w-md">
          <Link
            href="/"
            className="mb-6 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#062957]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Public Verification Portal
          </Link>

          <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-xl shadow-[#062957]/5 sm:p-9">
            <div className="mb-7 flex items-center gap-3 lg:hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/branding/rivexta-logo.png"
                alt="Rivexta Logo"
                className="h-9 w-auto object-contain"
              />
              <div className="text-sm font-extrabold text-[#062957]">
                RIVEXTA ADMIN
              </div>
            </div>

            <h2 className="text-2xl font-extrabold tracking-tight text-[#062957]">
              Administrator Sign In
            </h2>
            <p className="mt-1.5 text-sm text-slate-500">
              Sign in with your authorized Rivexta administrator account.
            </p>

            <div className="mt-7">
              <Suspense
                fallback={
                  <div className="flex justify-center py-8">
                    <Loader2 className="h-5 w-5 animate-spin text-[#062957]" />
                  </div>
                }
              >
                <LoginFormInner />
              </Suspense>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
