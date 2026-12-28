"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Search, Loader2 } from "lucide-react";

export function VerifySearchForm({
  initialValue = "",
  onSearch,
}: {
  initialValue?: string;
  onSearch?: (num: string) => void;
}) {
  const router = useRouter();
  const [value, setValue] = useState(initialValue);
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = value.trim().replace(/^#/, "");
    if (!cleaned) return;
    if (onSearch) {
      onSearch(cleaned);
      return;
    }
    setLoading(true);
    router.push(`/verify?number=${encodeURIComponent(cleaned)}`);
    window.setTimeout(() => setLoading(false), 600);
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2.5 sm:flex-row">
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Enter certificate number (e.g. 1010)"
          aria-label="Certificate Number"
          className="h-12 w-full rounded-xl border border-slate-300 bg-white pl-10 pr-4 text-sm font-medium text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#1E78E0] focus:ring-4 focus:ring-[#1E78E0]/15"
          required
        />
      </div>
      <button
        type="submit"
        disabled={loading}
        className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#1E78E0] px-6 text-sm font-bold text-white shadow-sm transition hover:bg-[#1B65C0] disabled:opacity-60"
      >
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Search className="h-4 w-4" />
        )}
        Verify Certificate
      </button>
    </form>
  );
}
