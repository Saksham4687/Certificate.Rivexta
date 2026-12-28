import Link from "next/link";
import { ShieldCheck, Lock } from "lucide-react";
import { createPublicClient } from "@/lib/supabase/server";
import { VerifySearchForm } from "@/components/verify/VerifySearchForm";
import { VerificationResultCard } from "@/components/verify/VerificationResultCard";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { DEFAULT_COMPANY } from "@/lib/constants";
import type { PublicVerificationResult } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function VerifyPage({
  searchParams,
}: {
  searchParams: Promise<{ number?: string }>;
}) {
  const { number: rawNumber } = await searchParams;
  const query = rawNumber?.trim() || "";

  let status: "IDLE" | "VALID" | "REVOKED" | "INVALID" | "ERROR" = "IDLE";
  let certificate: PublicVerificationResult | null = null;

  if (query) {
    const parsedNum = Number(query.replace(/^RVX-?/i, "").replace(/^#/, ""));
    if (!Number.isInteger(parsedNum) || parsedNum < 1000) {
      status = "INVALID";
    } else {
      try {
        const supabase = createPublicClient();
        const { data, error } = await supabase.rpc("verify_certificate_by_number", {
          p_number: parsedNum,
        });
        if (error) {
          console.error("[/verify]", error);
          status = "ERROR";
        } else {
          const row = Array.isArray(data) ? data[0] : data;
          if (!row) {
            status = "INVALID";
          } else {
            certificate = row as PublicVerificationResult;
            status = certificate.certificate_status;
          }
        }
      } catch (err) {
        console.error("[/verify:catch]", err);
        status = "ERROR";
      }
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F6F8FB]">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/branding/rivexta-logo.png"
              alt="Rivexta"
              className="h-9 w-auto object-contain"
            />
            <div className="leading-tight">
              <div className="text-sm font-extrabold text-[#062957]">
                {DEFAULT_COMPANY.name}
              </div>
              <div className="text-[11px] font-medium text-[#1C62B9]">
                Online Verification
              </div>
            </div>
          </Link>
          <Link
            href="/admin/login"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-[#062957] hover:bg-slate-50"
          >
            <Lock className="h-3.5 w-3.5" />
            Admin
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6 sm:py-14">
        <div className="mb-8 text-center">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#1E78E0]/10 px-3.5 py-1 text-xs font-bold tracking-wider text-[#062957] uppercase">
            <ShieldCheck className="h-3.5 w-3.5 text-[#1E78E0]" />
            Certificate Lookup
          </div>
          <h1 className="font-display mt-3 text-2xl font-bold text-[#062957] sm:text-4xl">
            Public Certificate Verification
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Verify your credentials instantly using your certificate number or
            by scanning the QR code on your certificate.
          </p>
        </div>

        <div className="mb-8 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <VerifySearchForm initialValue={query} />
        </div>

        {status === "ERROR" && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center text-sm text-rose-800">
            Unable to connect to the verification registry right now. Please try
            again shortly.
          </div>
        )}

        {(status === "VALID" || status === "REVOKED" || status === "INVALID") && (
          <VerificationResultCard
            status={status}
            certificate={certificate}
            queriedValue={query}
          />
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
