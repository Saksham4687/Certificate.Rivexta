"use client";

import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import { ACHIEVEMENT_RANKS, BRAND_COLORS, DEFAULT_COMPANY } from "@/lib/constants";
import {
  CERT_HEIGHT,
  CERT_PATHS,
  CERT_WIDTH,
  MEDAL_CENTER,
  buildMedalBeads,
  buildMedalRibbons,
  buildStarPath,
} from "@/lib/certificate-geometry";
import { buildVerificationUrl, formatDisplayDate } from "@/lib/validation";
import type { CertificateRenderData } from "@/lib/types";

const MEDAL_BEADS = buildMedalBeads(MEDAL_CENTER.x, MEDAL_CENTER.y, 44.5, 28);
const MEDAL_RIBBONS = buildMedalRibbons(MEDAL_CENTER.x, MEDAL_CENTER.y);
const MEDAL_STAR = buildStarPath(MEDAL_CENTER.x, MEDAL_CENTER.y, 21.5, 9.2);

export function CertificateCanvas({
  data,
  className = "",
}: {
  data: CertificateRenderData;
  className?: string;
}) {
  const rank = ACHIEVEMENT_RANKS[data.achievementRank];
  const [qrDataUrl, setQrDataUrl] = useState<string>("");

  const verifyUrl = data.verificationToken
    ? buildVerificationUrl(data.verificationToken, data.verifyBaseUrl)
    : `${(data.verifyBaseUrl || "https://certificates.rivexta.com").replace(/\/$/, "")}/verify`;

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(verifyUrl, {
      errorCorrectionLevel: "H",
      margin: 1,
      width: 280,
      color: {
        dark: BRAND_COLORS.navyDeep,
        light: "#FFFFFF",
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [verifyUrl]);

  const companyName = (data.companyName || DEFAULT_COMPANY.name).toUpperCase();
  const websiteDisplay = (data.websiteUrl || DEFAULT_COMPANY.websiteDisplay)
    .replace(/^https?:\/\//, "")
    .replace(/\/$/, "");
  const certType = (data.certificateType || DEFAULT_COMPANY.defaultCertificateType)
    .toUpperCase()
    .trim();
  const description = (data.description || DEFAULT_COMPANY.defaultDescription).trim();
  const signatoryName = (data.signatoryName || DEFAULT_COMPANY.defaultSignatoryName).trim();
  const signatoryDesignation = (
    data.signatoryDesignation || DEFAULT_COMPANY.defaultSignatoryDesignation
  ).trim();
  const recipientDisplay = data.recipientName?.trim() || "Recipient Name";
  const topicDisplay = data.courseTopic?.trim() || "Course / Training / Project Topic";
  const displayDate = data.issueDate ? formatDisplayDate(data.issueDate) : "28 December 2026";
  const certNoLabel =
    data.certificateNumber !== undefined && data.certificateNumber !== ""
      ? `Certificate No. ${data.certificateNumber}`
      : "Certificate No. 1010";

  const logoSrc = data.logoUrl || "/branding/rivexta-logo.png";

  // Auto-scale recipient serif name cleanly for long names
  const nameLength = recipientDisplay.length;
  const recipientFontSize =
    nameLength > 34 ? 22 : nameLength > 26 ? 26 : nameLength > 20 ? 30 : 34;

  return (
    <div
      className={`relative w-full overflow-hidden rounded-lg border border-slate-200 bg-[#FCFCF8] shadow-md ${className}`}
      style={{ aspectRatio: `${CERT_WIDTH} / ${CERT_HEIGHT}` }}
    >
      <svg
        viewBox={`0 0 ${CERT_WIDTH} ${CERT_HEIGHT}`}
        className="block h-full w-full select-none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <radialGradient id={`medal-grad-${rank.id}`} cx="38%" cy="30%" r="72%">
            <stop offset="0%" stopColor={rank.medalRing} />
            <stop offset="62%" stopColor={rank.medalOuter} />
            <stop offset="100%" stopColor={rank.accentDark} />
          </radialGradient>
          <linearGradient id={`ribbon-grad-${rank.id}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={rank.ribbonHighlight} />
            <stop offset="55%" stopColor={rank.ribbonMain} />
            <stop offset="100%" stopColor={rank.ribbonShade} />
          </linearGradient>
        </defs>

        {/* Paper background */}
        <rect x="0" y="0" width={CERT_WIDTH} height={CERT_HEIGHT} fill={BRAND_COLORS.paperBg} />

        {/* Symmetric inner double border frame */}
        <rect
          x="16"
          y="16"
          width={CERT_WIDTH - 32}
          height={CERT_HEIGHT - 32}
          fill="none"
          stroke="#264A78"
          strokeWidth="0.8"
        />
        <rect
          x="21"
          y="21"
          width={CERT_WIDTH - 42}
          height={CERT_HEIGHT - 42}
          fill="none"
          stroke={rank.accentPrimary}
          strokeWidth="1.5"
        />

        {/* Watermark logo centered behind text */}
        {data.showWatermark !== false && (
          <image
            href="/branding/rivexta-watermark.png"
            x={522 - 182}
            y={304 - 160}
            width="365"
            height="321"
            opacity="0.85"
            preserveAspectRatio="xMidYMid meet"
          />
        )}

        {/* Top-right corner accent & navy wedge */}
        <path d={CERT_PATHS.topRightAccentCurve} fill={rank.accentPrimary} />
        <path d={CERT_PATHS.topRightNavyCorner} fill={BRAND_COLORS.navyDeep} />

        {/* Bottom-right triple wave ribbons */}
        <path d={CERT_PATHS.bottomRightLightBlue} fill={BRAND_COLORS.lightBlue} />
        <path d={CERT_PATHS.bottomRightRoyalBlue} fill={BRAND_COLORS.royalBlue} />
        <path d={CERT_PATHS.bottomRightNavy} fill={BRAND_COLORS.navyDeep} />

        {/* Left side wave ribbons & deep navy panel */}
        <path d={CERT_PATHS.leftLightBlueRibbon} fill={BRAND_COLORS.lightBlue} />
        <path d={CERT_PATHS.leftRoyalBlueRibbon} fill={BRAND_COLORS.royalBlue} />
        <path d={CERT_PATHS.leftAccentTrim} fill={rank.accentPrimary} />
        <path d={CERT_PATHS.leftNavyPanel} fill={BRAND_COLORS.navyDeep} />

        {/* Achievement Rosette Medal */}
        <g>
          <path d={MEDAL_RIBBONS.leftTail} fill={rank.ribbonShade} />
          <path d={MEDAL_RIBBONS.rightTail} fill={rank.ribbonShade} />
          <path d={MEDAL_RIBBONS.centerTail} fill={`url(#ribbon-grad-${rank.id})`} />
          <circle
            cx={MEDAL_CENTER.x}
            cy={MEDAL_CENTER.y}
            r="52"
            fill={`url(#medal-grad-${rank.id})`}
          />
          {MEDAL_BEADS.map((b, idx) => (
            <circle
              key={idx}
              cx={b.x}
              cy={b.y}
              r="1.4"
              fill="#FFFFFF"
              opacity="0.72"
            />
          ))}
          <circle
            cx={MEDAL_CENTER.x}
            cy={MEDAL_CENTER.y}
            r="39.5"
            fill="#FFFFFF"
            opacity="0.88"
          />
          <circle cx={MEDAL_CENTER.x} cy={MEDAL_CENTER.y} r="37" fill={rank.medalInner} />
          <path d={MEDAL_STAR} fill={rank.medalStar} />
          <text
            x={MEDAL_CENTER.x}
            y={MEDAL_CENTER.y + 132}
            textAnchor="middle"
            fill={rank.accentLight}
            fontSize="8.2"
            fontWeight="700"
            letterSpacing="2.4"
            fontFamily="var(--font-montserrat), Montserrat, sans-serif"
          >
            {rank.shortLabel}
          </text>
        </g>

        {/* QR Code Card */}
        <g>
          <rect
            x={MEDAL_CENTER.x - 48}
            y="416"
            width="96"
            height="96"
            rx="6"
            fill="#FFFFFF"
            stroke={rank.accentLight}
            strokeWidth="2.2"
          />
          {qrDataUrl && (
            <image
              href={qrDataUrl}
              x={MEDAL_CENTER.x - 43}
              y="421"
              width="86"
              height="86"
            />
          )}
          <text
            x={MEDAL_CENTER.x}
            y="532"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="8.2"
            fontWeight="700"
            letterSpacing="1.6"
            fontFamily="var(--font-montserrat), Montserrat, sans-serif"
          >
            SCAN TO VERIFY
          </text>
        </g>

        {/* Center text & branding overlay using foreignObject for exact font metrics */}
        <foreignObject x="200" y="34" width="635" height="530">
          <div
            style={{
              width: "100%",
              height: "100%",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              textAlign: "center",
              color: BRAND_COLORS.navyText,
              fontFamily: "var(--font-montserrat), Montserrat, sans-serif",
              padding: "16px 34px 12px 34px",
              boxSizing: "border-box",
            }}
          >
            {/* Header Lockup */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "12px",
                marginTop: "2px",
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={logoSrc}
                alt="Rivexta Logo"
                style={{ height: "40px", width: "auto", objectFit: "contain" }}
              />
              <div style={{ textAlign: "left" }}>
                <div
                  style={{
                    fontSize: "13px",
                    fontWeight: 800,
                    letterSpacing: "0.7px",
                    color: BRAND_COLORS.navyText,
                    lineHeight: 1.2,
                  }}
                >
                  {companyName}
                </div>
                <div
                  style={{
                    fontSize: "9px",
                    fontWeight: 500,
                    color: BRAND_COLORS.nameBlue,
                    marginTop: "2px",
                  }}
                >
                  {websiteDisplay}
                </div>
              </div>
            </div>

            {/* CERTIFICATE Title */}
            <div
              style={{
                fontFamily: "var(--font-cinzel), Cinzel, Georgia, serif",
                fontSize: "47px",
                fontWeight: 700,
                letterSpacing: "6px",
                color: BRAND_COLORS.navyText,
                lineHeight: 1.05,
                marginTop: "14px",
              }}
            >
              CERTIFICATE
            </div>

            {/* OF ACHIEVEMENT + Flanking Metallic Rules */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "16px",
                marginTop: "6px",
                width: "100%",
              }}
            >
              <span
                style={{
                  width: "76px",
                  height: "1.6px",
                  backgroundColor: rank.accentPrimary,
                }}
              />
              <span
                style={{
                  fontSize: "11px",
                  fontWeight: 700,
                  letterSpacing: "3.8px",
                  color: rank.accentDark,
                }}
              >
                {certType}
              </span>
              <span
                style={{
                  width: "76px",
                  height: "1.6px",
                  backgroundColor: rank.accentPrimary,
                }}
              />
            </div>

            {/* Lead-in */}
            <div
              style={{
                fontSize: "10px",
                fontWeight: 500,
                color: BRAND_COLORS.mutedText,
                marginTop: "22px",
              }}
            >
              This certificate is proudly presented to
            </div>

            {/* Recipient Executive Serif Name */}
            <div
              style={{
                fontFamily: "var(--font-playfair), 'Playfair Display', Georgia, serif",
                fontSize: `${recipientFontSize}px`,
                fontWeight: 700,
                letterSpacing: "0.4px",
                color: BRAND_COLORS.nameBlue,
                lineHeight: 1.22,
                marginTop: "8px",
                paddingTop: "4px",
                paddingBottom: "6px",
                paddingLeft: "14px",
                paddingRight: "14px",
                maxWidth: "510px",
                whiteSpace: "nowrap",
              }}
            >
              {recipientDisplay}
            </div>

            {/* Divider rule under Recipient Name */}
            <div
              style={{
                width: "356px",
                height: "1.5px",
                backgroundColor: rank.accentPrimary,
                marginTop: "0px",
              }}
            />

            {/* Successfully completing */}
            <div
              style={{
                fontSize: "9.8px",
                fontWeight: 500,
                color: BRAND_COLORS.mutedText,
                marginTop: "16px",
              }}
            >
              for successfully completing
            </div>

            {/* Course / Topic */}
            <div
              style={{
                fontSize: "16px",
                fontWeight: 700,
                color: BRAND_COLORS.navyText,
                marginTop: "5px",
                maxWidth: "495px",
                lineHeight: 1.25,
              }}
            >
              {topicDisplay}
            </div>

            {/* Achievement Rank Pill */}
            {data.showRankBadge !== false && (
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  marginTop: "9px",
                  padding: "3px 12px",
                  borderRadius: "4px",
                  border: `1px solid ${rank.badgeBorder}`,
                  backgroundColor: rank.badgeBg,
                  color: rank.badgeText,
                  fontSize: "7.8px",
                  fontWeight: 700,
                  letterSpacing: "1.5px",
                }}
              >
                <span
                  style={{
                    color: rank.accentPrimary,
                    fontSize: "9px",
                    lineHeight: 1,
                  }}
                >
                  ★
                </span>
                {rank.shortLabel} ACHIEVEMENT
              </div>
            )}

            {/* Description Paragraph */}
            <div
              style={{
                fontSize: "8.8px",
                lineHeight: 1.56,
                color: BRAND_COLORS.mutedText,
                maxWidth: "495px",
                marginTop: "14px",
                fontWeight: 400,
              }}
            >
              {description}
            </div>

            {/* Bottom Date & Signatory Columns */}
            <div
              style={{
                marginTop: "auto",
                marginBottom: "22px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-end",
                width: "482px",
              }}
            >
              <div style={{ width: "164px", textAlign: "center" }}>
                <div
                  style={{
                    fontSize: "11.5px",
                    fontWeight: 700,
                    color: BRAND_COLORS.navyText,
                    marginBottom: "6px",
                  }}
                >
                  {displayDate}
                </div>
                <div style={{ height: "1px", backgroundColor: "#3A557A" }} />
                <div
                  style={{
                    fontSize: "8.8px",
                    fontWeight: 600,
                    color: BRAND_COLORS.navyText,
                    marginTop: "6px",
                  }}
                >
                  Date of Issue
                </div>
                <div
                  style={{
                    fontSize: "7.8px",
                    color: "#64748B",
                    marginTop: "2px",
                  }}
                >
                  {certNoLabel}
                </div>
              </div>

              <div style={{ width: "164px", textAlign: "center" }}>
                <div
                  style={{
                    height: "38px",
                    display: "flex",
                    alignItems: "flex-end",
                    justifyContent: "center",
                    marginBottom: "2px",
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/branding/rivexta-signature.png"
                    alt="Authorized Signature"
                    style={{
                      maxHeight: "36px",
                      width: "auto",
                      objectFit: "contain",
                    }}
                  />
                </div>
                <div style={{ height: "1px", backgroundColor: "#3A557A" }} />
                <div
                  style={{
                    fontSize: "9.2px",
                    fontWeight: 600,
                    color: BRAND_COLORS.navyText,
                    marginTop: "6px",
                  }}
                >
                  {signatoryName}
                </div>
                <div
                  style={{
                    fontSize: "7.8px",
                    color: "#64748B",
                    marginTop: "2px",
                  }}
                >
                  {signatoryDesignation}
                </div>
              </div>
            </div>
          </div>
        </foreignObject>
      </svg>
    </div>
  );
}
