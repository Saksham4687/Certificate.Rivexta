import Link from "next/link";
import { ShieldCheck, QrCode, Lock, CheckCircle2, ArrowRight } from "lucide-react";
import { VerifySearchForm } from "@/components/verify/VerifySearchForm";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { DEFAULT_COMPANY } from "@/lib/constants";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F6F8FB]">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/branding/rivexta-logo.png"
              alt="Rivexta Technologies LLP"
              className="h-9 w-auto object-contain"
            />
            <div className="leading-tight">
              <div className="text-sm font-extrabold tracking-wide text-[#062957]">
                RIVEXTA TECHNOLOGIES LLP
              </div>
              <div className="text-[11px] font-medium text-[#1C62B9]">
                Certificate Verification Portal
              </div>
            </div>
          </Link>

          <nav className="flex items-center gap-3">
            <Link
              href="/verify"
              className="hidden rounded-lg px-3 py-1.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-[#062957] sm:inline-flex"
            >
              Verify Certificate
            </Link>
            <Link
              href="/admin/login"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#062957] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#0B3466] sm:text-sm"
            >
              <Lock className="h-3.5 w-3.5" />
              Admin Login
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1">
        <section className="relative overflow-hidden border-b border-slate-200/70 bg-white">
          {/* Subtle decorative navy/blue accent curves echoing official certificate */}
          <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#1E78E0]/8 blur-3xl" />
          <div className="pointer-events-none absolute -left-24 bottom-0 h-72 w-72 rounded-full bg-[#C9A23A]/10 blur-3xl" />

          <div className="relative mx-auto max-w-4xl px-4 py-16 text-center sm:px-6 sm:py-24">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#1E78E0]/20 bg-[#1E78E0]/5 px-4 py-1.5 text-xs font-bold tracking-wider text-[#062957] uppercase">
              <ShieldCheck className="h-4 w-4 text-[#1E78E0]" />
              Official Authenticity Verification
            </div>

            <h1 className="font-display mt-6 text-3xl font-bold tracking-tight text-[#062957] sm:text-5xl">
              Verify Rivexta Certificates
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
              Confirm the authenticity of any certificate issued by{" "}
              <strong className="font-semibold text-[#062957]">
                {DEFAULT_COMPANY.name}
              </strong>{" "}
              instantly. Enter the unique certificate number below or scan the QR
              code printed on the certificate.
            </p>

            <div className="mx-auto mt-8 max-w-xl rounded-2xl border border-slate-200 bg-white p-4 shadow-xl shadow-[#062957]/6 sm:p-5">
              <VerifySearchForm />
              <p className="mt-3 text-xs text-slate-500">
                Verify your credentials instantly using your certificate number
                or by scanning the QR code printed on your certificate.
              </p>
            </div>
          </div>
        </section>

        {/* Trust pillars */}
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <div className="grid gap-5 md:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#062957] text-[#E8CB6D]">
                <QrCode className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-base font-bold text-[#062957]">
                Unique QR Token Verification
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Every certificate embeds a cryptographically unpredictable QR
                verification token separate from its sequential certificate
                number.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#1E78E0] text-white">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-base font-bold text-[#062957]">
                Real-Time Revocation Sync
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Every verification check reads directly from our live official
                records. Revoked certificates are flagged immediately, even on
                previously downloaded PDFs.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#C9A23A]/15 text-[#8E6F1E]">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-base font-bold text-[#062957]">
                Official Achievement Tiers
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Bronze, Silver, Gold, and Platinum achievement ranks are
                explicitly approved by authorized administrators prior to
                issuance.
              </p>
            </div>
          </div>

          <div className="mt-10 flex flex-col items-center justify-between gap-4 rounded-2xl bg-[#062957] px-6 py-7 text-white sm:flex-row sm:px-8">
            <div>
              <h3 className="text-lg font-bold">
                Have a certificate number to check?
              </h3>
              <p className="mt-1 text-sm text-sky-200">
                Open the dedicated verification lookup tool to view full
                credential details.
              </p>
            </div>
            <Link
              href="/verify"
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#C9A23A] px-5 py-2.5 text-sm font-bold text-[#062957] transition hover:bg-[#E8CB6D]"
            >
              Open Verification Page
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
