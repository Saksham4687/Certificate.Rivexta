import { Award, CheckCircle2, Ban } from "lucide-react";
import { ACHIEVEMENT_RANKS } from "@/lib/constants";
import type { AchievementRank, CertificateStatus } from "@/lib/types";
import { cn } from "@/lib/validation";

export function RankBadge({
  rank,
  showIcon = true,
  className,
}: {
  rank: AchievementRank;
  showIcon?: boolean;
  className?: string;
}) {
  const theme = ACHIEVEMENT_RANKS[rank];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold tracking-wider uppercase",
        theme.uiBg,
        theme.uiBorder,
        theme.uiText,
        className
      )}
    >
      {showIcon ? (
        <Award className="h-3 w-3 shrink-0" style={{ color: theme.accentPrimary }} />
      ) : (
        <span className={cn("h-1.5 w-1.5 rounded-full", theme.uiDot)} />
      )}
      {theme.shortLabel}
    </span>
  );
}

export function StatusBadge({
  status,
  className,
}: {
  status: CertificateStatus;
  className?: string;
}) {
  if (status === "REVOKED") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-rose-700 uppercase",
          className
        )}
      >
        <Ban className="h-3 w-3" />
        REVOKED
      </span>
    );
  }
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold tracking-wide text-emerald-700 uppercase",
        className
      )}
    >
      <CheckCircle2 className="h-3 w-3" />
      VALID
    </span>
  );
}
