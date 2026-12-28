"use client";

import { useState } from "react";
import { Search, Loader2, ShieldCheck } from "lucide-react";
import { VerificationResultCard } from "@/components/verify/VerificationResultCard";
import type { PublicVerificationResult } from "@/lib/types";

export function AdminVerifyTool() {
  const [input, setInput] = useState("");
  const [mode, setMode] = useState<"number" | "token">("number");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    status: "VALID" | "REVOKED" | "INVALID";
    certificate: PublicVerificationResult | null;
    query: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = input.trim();
    if (!cleaned) return;
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const qs =
        mode === "number"
          ? `number=${encodeURIComponent(cleaned.replace(/^#/, ""))}`
          : `token=${encodeURIComponent(cleaned)}`;
      const res = await fetch(`/api/verify?${qs}`, { cache: "no-store" });
      const payload = await res.json();
      if (!res.ok) {
        setError(payload.error || "Verification failed.");
      } else {
        setResult({
          status: payload.status,
          certificate: payload.certificate ?? null,
          query: cleaned,
        });
      }
    } catch {
      setError("Unable to reach verification endpoint.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-[#062957]">
          Certificate Verification
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Test live database verification using either a sequential certificate
          number or the unique QR verification token.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4 inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
          <button
            type="button"
            onClick={() => {
              setMode("number");
              setInput("");
              setResult(null);
            }}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
              mode === "number"
                ? "bg-[#062957] text-white"
                : "text-slate-600 hover:text-[#062957]"
            }`}
          >
            By Certificate Number
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("token");
              setInput("");
              setResult(null);
            }}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
              mode === "token"
                ? "bg-[#062957] text-white"
                : "text-slate-600 hover:text-[#062957]"
            }`}
          >
            By QR Token
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              required
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                mode === "number"
                  ? "Enter certificate number (e.g. 1010)"
                  : "Paste unique QR verification token..."
              }
              className="h-11 w-full rounded-xl border border-slate-300 pl-10 pr-4 text-sm outline-none focus:border-[#1E78E0] focus:ring-4 focus:ring-[#1E78E0]/15"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#1E78E0] px-5 text-sm font-bold text-white hover:bg-[#1B65C0] disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ShieldCheck className="h-4 w-4" />
            )}
            Check Record
          </button>
        </form>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800">
            {error}
          </div>
        )}
      </div>

      {result && (
        <VerificationResultCard
          status={result.status}
          certificate={result.certificate}
          queriedValue={result.query}
        />
      )}
    </div>
  );
}
