"use client";

import { useState } from "react";
import {
  KeyRound,
  Mail,
  ShieldCheck,
  Loader2,
  Send,
  Eye,
  EyeOff,
  CheckCircle2,
} from "lucide-react";
import { useToast } from "@/components/ui/ToastProvider";
import type { AdminProfile } from "@/lib/types";

export function AccountSecurityForm({ admin }: { admin: AdminProfile }) {
  const toast = useToast();

  // Password form state
  const [pwCurrent, setPwCurrent] = useState("");
  const [pwNew, setPwNew] = useState("");
  const [pwConfirm, setPwConfirm] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [pwLoading, setPwLoading] = useState(false);
  const [pwSuccess, setPwSuccess] = useState<string | null>(null);
  const [pwError, setPwError] = useState<string | null>(null);

  // Email form state
  const [newEmail, setNewEmail] = useState("");
  const [emailCurrentPw, setEmailCurrentPw] = useState("");
  const [emailLoading, setEmailLoading] = useState(false);
  const [emailSuccess, setEmailSuccess] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);

  // Reset link state
  const [resetLoading, setResetLoading] = useState(false);

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError(null);
    setPwSuccess(null);

    if (pwNew.length < 8) {
      setPwError("New password must be at least 8 characters.");
      return;
    }
    if (pwNew !== pwConfirm) {
      setPwError("New passwords do not match.");
      return;
    }

    setPwLoading(true);
    try {
      const res = await fetch("/api/auth/update-account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "password",
          currentPassword: pwCurrent,
          newPassword: pwNew,
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        setPwError(payload.error || "Failed to update password.");
        toast.error("Password update failed", payload.error);
        return;
      }
      setPwSuccess(payload.message);
      setPwCurrent("");
      setPwNew("");
      setPwConfirm("");
      toast.success("Password updated", "Use your new password on next sign-in.");
    } catch {
      setPwError("Network error while updating password.");
    } finally {
      setPwLoading(false);
    }
  };

  const handleEmailChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailError(null);
    setEmailSuccess(null);

    if (!newEmail.trim()) {
      setEmailError("Enter a valid new email address.");
      return;
    }

    setEmailLoading(true);
    try {
      const res = await fetch("/api/auth/update-account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "email",
          currentPassword: emailCurrentPw,
          newEmail: newEmail.trim(),
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        setEmailError(payload.error || "Failed to update email.");
        toast.error("Email update failed", payload.error);
        return;
      }
      setEmailSuccess(payload.message);
      setNewEmail("");
      setEmailCurrentPw("");
      toast.success("Verification email sent", payload.message);
    } catch {
      setEmailError("Network error while requesting email change.");
    } finally {
      setEmailLoading(false);
    }
  };

  const handleSendResetLink = async () => {
    setResetLoading(true);
    try {
      const res = await fetch("/api/auth/update-account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "send_reset" }),
      });
      const payload = await res.json();
      if (!res.ok) {
        toast.error("Could not send reset email", payload.error);
        return;
      }
      toast.success("Reset email sent", payload.message);
    } catch {
      toast.error("Network error while sending reset email.");
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-[#062957]">
          Account & Security
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Admin-only credentials management. Update your administrator email,
          change your password, or send a secure recovery link.
        </p>
      </div>

      {/* Current Admin Summary */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#062957] text-[#E8CB6D]">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-extrabold text-[#062957]">
              {admin.full_name}
            </p>
            <p className="text-xs font-medium text-slate-500">
              {admin.email} ·{" "}
              <span className="font-bold uppercase text-[#1E78E0]">
                {admin.role.replace("_", " ")}
              </span>
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleSendResetLink}
          disabled={resetLoading}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-[#062957] transition hover:bg-slate-50 disabled:opacity-60"
        >
          {resetLoading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Send className="h-3.5 w-3.5 text-[#1E78E0]" />
          )}
          Send Password Reset Email
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Change Password Card */}
        <form
          onSubmit={handlePasswordChange}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#1E78E0]/10 text-[#1E78E0]">
              <KeyRound className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#062957]">
                Change Password
              </h2>
              <p className="text-xs text-slate-500">
                Requires your current password to confirm.
              </p>
            </div>
          </div>

          {pwError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800">
              {pwError}
            </div>
          )}
          {pwSuccess && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {pwSuccess}
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              Current Password
            </label>
            <div className="relative">
              <input
                type={showPw ? "text" : "password"}
                required
                value={pwCurrent}
                onChange={(e) => setPwCurrent(e.target.value)}
                autoComplete="current-password"
                className="h-10 w-full rounded-xl border border-slate-300 px-3 pr-10 text-sm outline-none focus:border-[#1E78E0] focus:ring-4 focus:ring-[#1E78E0]/15"
              />
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                aria-label="Toggle password visibility"
              >
                {showPw ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              New Password (min 8 chars)
            </label>
            <input
              type={showPw ? "text" : "password"}
              required
              minLength={8}
              value={pwNew}
              onChange={(e) => setPwNew(e.target.value)}
              autoComplete="new-password"
              className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-[#1E78E0] focus:ring-4 focus:ring-[#1E78E0]/15"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              Confirm New Password
            </label>
            <input
              type={showPw ? "text" : "password"}
              required
              minLength={8}
              value={pwConfirm}
              onChange={(e) => setPwConfirm(e.target.value)}
              autoComplete="new-password"
              className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-[#1E78E0] focus:ring-4 focus:ring-[#1E78E0]/15"
            />
          </div>

          <button
            type="submit"
            disabled={pwLoading}
            className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#062957] text-xs font-bold text-white transition hover:bg-[#0B3466] disabled:opacity-60"
          >
            {pwLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Update Password
          </button>
        </form>

        {/* Change Admin Email Card */}
        <form
          onSubmit={handleEmailChange}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#C9A23A]/15 text-[#8E6F1E]">
              <Mail className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#062957]">
                Change Administrator Email
              </h2>
              <p className="text-xs text-slate-500">
                Sends a confirmation link before switching login email.
              </p>
            </div>
          </div>

          {emailError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800">
              {emailError}
            </div>
          )}
          {emailSuccess && (
            <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{emailSuccess}</span>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              Current Email
            </label>
            <input
              type="email"
              value={admin.email}
              disabled
              className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              New Administrator Email
            </label>
            <input
              type="email"
              required
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="new-admin@rivexta.com"
              className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-[#1E78E0] focus:ring-4 focus:ring-[#1E78E0]/15"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              Confirm with Current Password
            </label>
            <input
              type="password"
              required
              value={emailCurrentPw}
              onChange={(e) => setEmailCurrentPw(e.target.value)}
              autoComplete="current-password"
              className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-[#1E78E0] focus:ring-4 focus:ring-[#1E78E0]/15"
            />
          </div>

          <button
            type="submit"
            disabled={emailLoading}
            className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#1E78E0] text-xs font-bold text-white transition hover:bg-[#1B65C0] disabled:opacity-60"
          >
            {emailLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Request Email Change
          </button>
        </form>
      </div>
    </div>
  );
}
