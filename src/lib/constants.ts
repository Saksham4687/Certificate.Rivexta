import type { AchievementRank } from "./types";

export const DEFAULT_COMPANY = {
  name: process.env.NEXT_PUBLIC_COMPANY_NAME || "Rivexta Technologies LLP",
  tagline: "Building Intelligence Solutions",
  website: process.env.NEXT_PUBLIC_COMPANY_WEBSITE || "https://www.rivexta.com",
  websiteDisplay: (
    process.env.NEXT_PUBLIC_COMPANY_WEBSITE || "https://www.rivexta.com"
  )
    .replace(/^https?:\/\//, "")
    .replace(/\/$/, ""),
  email: process.env.NEXT_PUBLIC_CONTACT_EMAIL || "contact@rivexta.com",
  defaultSignatoryName: "V. Borde",
  defaultSignatoryDesignation: "Director",
  defaultCertificateType: "OF ACHIEVEMENT",
  defaultDescription:
    "This certificate recognises the dedication, discipline and effort shown throughout the programme. The recipient took an active part at every stage, applied new knowledge to practical tasks and demonstrated a strong commitment to learning and teamwork. We appreciate this contribution and wish continued success in all future professional endeavours.",
};

export interface RankTheme {
  id: AchievementRank;
  label: string;
  shortLabel: string;
  tagline: string;
  // Core certificate accent palette (keeps official Rivexta navy/blue identity intact)
  accentPrimary: string;
  accentLight: string;
  accentDark: string;
  medalOuter: string;
  medalRing: string;
  medalInner: string;
  medalStar: string;
  ribbonMain: string;
  ribbonShade: string;
  ribbonHighlight: string;
  badgeBg: string;
  badgeBorder: string;
  badgeText: string;
  uiBg: string;
  uiBorder: string;
  uiText: string;
  uiDot: string;
  description: string;
}

export const ACHIEVEMENT_RANKS: Record<AchievementRank, RankTheme> = {
  BRONZE: {
    id: "BRONZE",
    label: "Bronze Achievement",
    shortLabel: "BRONZE",
    tagline: "Foundation Excellence",
    accentPrimary: "#B87333",
    accentLight: "#DF9C63",
    accentDark: "#834D1E",
    medalOuter: "#C47D3E",
    medalRing: "#E3A76E",
    medalInner: "#072B59",
    medalStar: "#E8B07B",
    ribbonMain: "#B87333",
    ribbonShade: "#8F5422",
    ribbonHighlight: "#D89457",
    badgeBg: "#FBF4EE",
    badgeBorder: "#CD8B4E",
    badgeText: "#7B4517",
    uiBg: "bg-amber-50",
    uiBorder: "border-amber-700/25",
    uiText: "text-amber-900",
    uiDot: "bg-[#B87333]",
    description:
      "Awarded for successful programme completion with consistent discipline, practical participation, and foundational mastery.",
  },
  SILVER: {
    id: "SILVER",
    label: "Silver Achievement",
    shortLabel: "SILVER",
    tagline: "Commendable Proficiency",
    accentPrimary: "#8E9BAA",
    accentLight: "#C6D0DB",
    accentDark: "#53606E",
    medalOuter: "#9AA7B6",
    medalRing: "#D6DFE8",
    medalInner: "#072B59",
    medalStar: "#E2E8F0",
    ribbonMain: "#9AA7B6",
    ribbonShade: "#6E7C8C",
    ribbonHighlight: "#CBD5E1",
    badgeBg: "#F4F6F9",
    badgeBorder: "#9AA7B6",
    badgeText: "#3F4C5B",
    uiBg: "bg-slate-100",
    uiBorder: "border-slate-400/40",
    uiText: "text-slate-700",
    uiDot: "bg-slate-400",
    description:
      "Awarded for commendable technical proficiency, dependable execution of assignments, and strong collaborative contribution.",
  },
  GOLD: {
    id: "GOLD",
    label: "Gold Achievement",
    shortLabel: "GOLD",
    tagline: "Outstanding Distinction",
    accentPrimary: "#C9A23A",
    accentLight: "#E8CB6D",
    accentDark: "#8E6F1E",
    medalOuter: "#CFA83F",
    medalRing: "#ECD27B",
    medalInner: "#072B59",
    medalStar: "#E8C764",
    ribbonMain: "#D4AE45",
    ribbonShade: "#A78424",
    ribbonHighlight: "#ECD078",
    badgeBg: "#FBF7EA",
    badgeBorder: "#CFA83F",
    badgeText: "#7C5F11",
    uiBg: "bg-yellow-50",
    uiBorder: "border-yellow-600/30",
    uiText: "text-yellow-900",
    uiDot: "bg-[#CFA83F]",
    description:
      "Awarded for outstanding distinction, initiative across practical challenges, and exemplary mastery of core concepts.",
  },
  PLATINUM: {
    id: "PLATINUM",
    label: "Platinum Achievement",
    shortLabel: "PLATINUM",
    tagline: "Supreme Merit",
    accentPrimary: "#7C8FA6",
    accentLight: "#DCE6F2",
    accentDark: "#3F536B",
    medalOuter: "#B8C7D9",
    medalRing: "#EEF4FA",
    medalInner: "#06254E",
    medalStar: "#F2F7FC",
    ribbonMain: "#A3B5CA",
    ribbonShade: "#6E829B",
    ribbonHighlight: "#E4EDF6",
    badgeBg: "#F1F5FA",
    badgeBorder: "#8BA2BC",
    badgeText: "#233952",
    uiBg: "bg-sky-50",
    uiBorder: "border-slate-500/30",
    uiText: "text-slate-900",
    uiDot: "bg-slate-600",
    description:
      "Reserved for our highest tier of merit, recognizing exceptional innovation, leadership, and comprehensive excellence.",
  },
};

export const RANK_LIST: RankTheme[] = [
  ACHIEVEMENT_RANKS.BRONZE,
  ACHIEVEMENT_RANKS.SILVER,
  ACHIEVEMENT_RANKS.GOLD,
  ACHIEVEMENT_RANKS.PLATINUM,
];

export const BRAND_COLORS = {
  navyDeep: "#062957",
  navyDark: "#05224A",
  navyText: "#0B2E5E",
  royalBlue: "#1E78E0",
  lightBlue: "#6BB0F5",
  nameBlue: "#1C62B9",
  paperBg: "#FCFCF8",
  mutedText: "#525C68",
};
