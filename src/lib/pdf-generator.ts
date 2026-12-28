import fs from "node:fs/promises";
import path from "node:path";
import { PDFDocument, rgb, type PDFFont, type PDFImage } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import QRCode from "qrcode";
import JSZip from "jszip";
import { ACHIEVEMENT_RANKS, BRAND_COLORS, DEFAULT_COMPANY } from "./constants";
import {
  CERT_HEIGHT,
  CERT_PATHS,
  CERT_WIDTH,
  MEDAL_CENTER,
  buildMedalBeads,
  buildMedalRibbons,
  buildStarPath,
} from "./certificate-geometry";
import {
  buildVerificationUrl,
  formatDisplayDate,
  sanitizeFilename,
} from "./validation";
import type { CertificateRenderData } from "./types";

function hexToRgb(hex: string) {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return rgb(r, g, b);
}

// Cache static binary assets across warm serverless invocations
let cachedAssets: {
  cinzelBold: Uint8Array;
  playfairBold: Uint8Array;
  montRegular: Uint8Array;
  montMedium: Uint8Array;
  montSemiBold: Uint8Array;
  montBold: Uint8Array;
  logoPng: Uint8Array;
  watermarkPng: Uint8Array;
  signaturePng: Uint8Array;
} | null = null;

async function loadAssets() {
  if (cachedAssets) return cachedAssets;

  const fontsDir = path.join(process.cwd(), "public", "fonts");
  const brandingDir = path.join(process.cwd(), "public", "branding");

  const [
    cinzelBold,
    playfairBold,
    montRegular,
    montMedium,
    montSemiBold,
    montBold,
    logoPng,
    watermarkPng,
    signaturePng,
  ] = await Promise.all([
    fs.readFile(path.join(fontsDir, "Cinzel-Bold.ttf")),
    fs.readFile(path.join(fontsDir, "PlayfairDisplay-Bold.ttf")),
    fs.readFile(path.join(fontsDir, "Montserrat-Regular.ttf")),
    fs.readFile(path.join(fontsDir, "Montserrat-Medium.ttf")),
    fs.readFile(path.join(fontsDir, "Montserrat-SemiBold.ttf")),
    fs.readFile(path.join(fontsDir, "Montserrat-Bold.ttf")),
    fs.readFile(path.join(brandingDir, "rivexta-logo.png")),
    fs.readFile(path.join(brandingDir, "rivexta-watermark.png")),
    fs.readFile(path.join(brandingDir, "rivexta-signature.png")),
  ]);

  cachedAssets = {
    cinzelBold,
    playfairBold,
    montRegular,
    montMedium,
    montSemiBold,
    montBold,
    logoPng,
    watermarkPng,
    signaturePng,
  };
  return cachedAssets;
}

function wrapText(
  text: string,
  font: PDFFont,
  fontSize: number,
  maxWidth: number
): string[] {
  const words = text.replace(/\s+/g, " ").trim().split(" ");
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];
  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

function drawTrackedTextCentered(
  page: import("pdf-lib").PDFPage,
  text: string,
  cx: number,
  baselineYTop: number,
  font: PDFFont,
  size: number,
  color: import("pdf-lib").RGB,
  letterSpacing = 0
) {
  const chars = Array.from(text);
  const rawWidths = chars.map((ch) => font.widthOfTextAtSize(ch, size));
  const totalWidth =
    rawWidths.reduce((a, b) => a + b, 0) +
    Math.max(0, chars.length - 1) * letterSpacing;
  let x = cx - totalWidth / 2;
  const yPdf = CERT_HEIGHT - baselineYTop;

  for (let i = 0; i < chars.length; i++) {
    page.drawText(chars[i], { x, y: yPdf, size, font, color });
    x += rawWidths[i] + letterSpacing;
  }
  return totalWidth;
}

function fitFontSize(
  text: string,
  font: PDFFont,
  preferred: number,
  min: number,
  maxWidth: number
): number {
  let size = preferred;
  while (size > min && font.widthOfTextAtSize(text, size) > maxWidth) {
    size -= 1;
  }
  return size;
}

async function resolveCustomLogoImage(
  pdfDoc: PDFDocument,
  logoUrl: string | null | undefined,
  defaultLogoBytes: Uint8Array
): Promise<PDFImage> {
  if (logoUrl && /^https?:\/\//i.test(logoUrl)) {
    try {
      const res = await fetch(logoUrl, { signal: AbortSignal.timeout(4000) });
      if (res.ok) {
        const bytes = new Uint8Array(await res.arrayBuffer());
        const contentType = res.headers.get("content-type") || "";
        if (contentType.includes("jpeg") || contentType.includes("jpg")) {
          return await pdfDoc.embedJpg(bytes);
        }
        return await pdfDoc.embedPng(bytes);
      }
    } catch {
      // Fallback cleanly to bundled official Rivexta logo
    }
  }
  return await pdfDoc.embedPng(defaultLogoBytes);
}

interface EmbeddedBundle {
  cinzelBold: PDFFont;
  playfairBold: PDFFont;
  montRegular: PDFFont;
  montMedium: PDFFont;
  montSemiBold: PDFFont;
  montBold: PDFFont;
  logoImage: PDFImage;
  watermarkImage: PDFImage;
  signatureImage: PDFImage;
}

async function prepareEmbeddedBundle(
  pdfDoc: PDFDocument,
  logoUrl?: string | null
): Promise<EmbeddedBundle> {
  pdfDoc.registerFontkit(fontkit);
  const assets = await loadAssets();

  const [
    cinzelBold,
    playfairBold,
    montRegular,
    montMedium,
    montSemiBold,
    montBold,
    logoImage,
    watermarkImage,
    signatureImage,
  ] = await Promise.all([
    pdfDoc.embedFont(assets.cinzelBold, { subset: true }),
    pdfDoc.embedFont(assets.playfairBold, { subset: true }),
    pdfDoc.embedFont(assets.montRegular, { subset: true }),
    pdfDoc.embedFont(assets.montMedium, { subset: true }),
    pdfDoc.embedFont(assets.montSemiBold, { subset: true }),
    pdfDoc.embedFont(assets.montBold, { subset: true }),
    resolveCustomLogoImage(pdfDoc, logoUrl, assets.logoPng),
    pdfDoc.embedPng(assets.watermarkPng),
    pdfDoc.embedPng(assets.signaturePng),
  ]);

  return {
    cinzelBold,
    playfairBold,
    montRegular,
    montMedium,
    montSemiBold,
    montBold,
    logoImage,
    watermarkImage,
    signatureImage,
  };
}

function drawTopLeftSvg(
  page: import("pdf-lib").PDFPage,
  svgPath: string,
  color: import("pdf-lib").RGB
) {
  // pdf-lib drawSvgPath uses origin at (x, y) with Y pointing downward — matches browser SVG viewBox directly!
  page.drawSvgPath(svgPath, {
    x: 0,
    y: CERT_HEIGHT,
    color,
    borderWidth: 0,
  });
}

async function renderCertificatePage(
  pdfDoc: PDFDocument,
  bundle: EmbeddedBundle,
  data: CertificateRenderData
) {
  const page = pdfDoc.addPage([CERT_WIDTH, CERT_HEIGHT]);
  const rank = ACHIEVEMENT_RANKS[data.achievementRank];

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
  const displayDate = formatDisplayDate(data.issueDate);
  const certNoLabel =
    data.certificateNumber !== undefined && data.certificateNumber !== ""
      ? `Certificate No. ${data.certificateNumber}`
      : "Certificate No. 1010";

  // 1. Paper background
  page.drawRectangle({
    x: 0,
    y: 0,
    width: CERT_WIDTH,
    height: CERT_HEIGHT,
    color: hexToRgb(BRAND_COLORS.paperBg),
  });

  // 2. Symmetric inner double border frame (matches reference template)
  // Outer thin navy border
  page.drawRectangle({
    x: 16,
    y: 16,
    width: CERT_WIDTH - 32,
    height: CERT_HEIGHT - 32,
    borderColor: hexToRgb("#264A78"),
    borderWidth: 0.8,
  });
  // Inner thin rank-accent border
  page.drawRectangle({
    x: 21,
    y: 21,
    width: CERT_WIDTH - 42,
    height: CERT_HEIGHT - 42,
    borderColor: hexToRgb(rank.accentPrimary),
    borderWidth: 1.5,
  });

  // 3. Subtle watermark centered behind recipient & topic
  if (data.showWatermark !== false) {
    const wmW = 365;
    const wmH = (bundle.watermarkImage.height / bundle.watermarkImage.width) * wmW;
    page.drawImage(bundle.watermarkImage, {
      x: 522 - wmW / 2,
      y: CERT_HEIGHT - (304 + wmH / 2),
      width: wmW,
      height: wmH,
      opacity: 0.85,
    });
  }

  // 4. Curved corner ribbons (Top-Right & Bottom-Right)
  drawTopLeftSvg(page, CERT_PATHS.topRightAccentCurve, hexToRgb(rank.accentPrimary));
  drawTopLeftSvg(page, CERT_PATHS.topRightNavyCorner, hexToRgb(BRAND_COLORS.navyDeep));

  drawTopLeftSvg(page, CERT_PATHS.bottomRightLightBlue, hexToRgb(BRAND_COLORS.lightBlue));
  drawTopLeftSvg(page, CERT_PATHS.bottomRightRoyalBlue, hexToRgb(BRAND_COLORS.royalBlue));
  drawTopLeftSvg(page, CERT_PATHS.bottomRightNavy, hexToRgb(BRAND_COLORS.navyDeep));

  // 5. Left side layered wave ribbons & deep navy panel
  drawTopLeftSvg(page, CERT_PATHS.leftLightBlueRibbon, hexToRgb(BRAND_COLORS.lightBlue));
  drawTopLeftSvg(page, CERT_PATHS.leftRoyalBlueRibbon, hexToRgb(BRAND_COLORS.royalBlue));
  drawTopLeftSvg(page, CERT_PATHS.leftAccentTrim, hexToRgb(rank.accentPrimary));
  drawTopLeftSvg(page, CERT_PATHS.leftNavyPanel, hexToRgb(BRAND_COLORS.navyDeep));

  // 6. Achievement Rosette Medal (top of left navy panel)
  const ribbons = buildMedalRibbons(MEDAL_CENTER.x, MEDAL_CENTER.y);
  drawTopLeftSvg(page, ribbons.leftTail, hexToRgb(rank.ribbonShade));
  drawTopLeftSvg(page, ribbons.rightTail, hexToRgb(rank.ribbonShade));
  drawTopLeftSvg(page, ribbons.centerTail, hexToRgb(rank.ribbonMain));

  const medalY = CERT_HEIGHT - MEDAL_CENTER.y;
  // Outer rim
  page.drawCircle({
    x: MEDAL_CENTER.x,
    y: medalY,
    size: 52,
    color: hexToRgb(rank.medalOuter),
  });
  // Slight highlight inner ring
  page.drawCircle({
    x: MEDAL_CENTER.x,
    y: medalY,
    size: 48,
    color: hexToRgb(rank.medalRing),
  });
  // Beaded dots along outer ring
  const beads = buildMedalBeads(MEDAL_CENTER.x, MEDAL_CENTER.y, 44.5, 28);
  for (const bead of beads) {
    page.drawCircle({
      x: bead.x,
      y: CERT_HEIGHT - bead.y,
      size: 1.4,
      color: rgb(1, 1, 1),
      opacity: 0.72,
    });
  }
  // White divider ring
  page.drawCircle({
    x: MEDAL_CENTER.x,
    y: medalY,
    size: 39.5,
    color: rgb(1, 1, 1),
    opacity: 0.85,
  });
  // Deep navy disc
  page.drawCircle({
    x: MEDAL_CENTER.x,
    y: medalY,
    size: 37,
    color: hexToRgb(rank.medalInner),
  });
  // 5-point star centered in medal
  const starPath = buildStarPath(MEDAL_CENTER.x, MEDAL_CENTER.y, 21.5, 9.2);
  drawTopLeftSvg(page, starPath, hexToRgb(rank.medalStar));

  // Small rank label right below medal ribbons for unmistakable distinction
  drawTrackedTextCentered(
    page,
    rank.shortLabel,
    MEDAL_CENTER.x,
    MEDAL_CENTER.y + 132,
    bundle.montBold,
    7.8,
    hexToRgb(rank.accentLight),
    2.4
  );

  // 7. QR Code card (bottom of left navy panel)
  const qrSize = 96;
  const qrX = MEDAL_CENTER.x - qrSize / 2;
  const qrYTop = 416;
  const qrUrl = data.verificationToken
    ? buildVerificationUrl(data.verificationToken, data.verifyBaseUrl)
    : `${(data.verifyBaseUrl || "https://certificates.rivexta.com").replace(/\/$/, "")}/verify`;

  const qrPngBuffer = await QRCode.toBuffer(qrUrl, {
    type: "png",
    errorCorrectionLevel: "H",
    margin: 1,
    width: 360,
    color: {
      dark: BRAND_COLORS.navyDeep,
      light: "#FFFFFF",
    },
  });
  const qrImage = await pdfDoc.embedPng(qrPngBuffer);

  // Crisp white rounded-feel card behind QR
  page.drawRectangle({
    x: qrX,
    y: CERT_HEIGHT - (qrYTop + qrSize),
    width: qrSize,
    height: qrSize,
    color: rgb(1, 1, 1),
    borderColor: hexToRgb(rank.accentLight),
    borderWidth: 2.2,
  });
  page.drawImage(qrImage, {
    x: qrX + 5,
    y: CERT_HEIGHT - (qrYTop + qrSize - 5),
    width: qrSize - 10,
    height: qrSize - 10,
  });

  drawTrackedTextCentered(
    page,
    "SCAN TO VERIFY",
    MEDAL_CENTER.x,
    qrYTop + qrSize + 20,
    bundle.montBold,
    8.2,
    rgb(1, 1, 1),
    1.5
  );

  // 8. Center column anchor
  const cx = 520;

  // Header Logo + Company Name lockup
  const logoH = 40;
  const logoW = (bundle.logoImage.width / bundle.logoImage.height) * logoH;
  const nameSize = 12.6;
  const companyTextW = bundle.montBold.widthOfTextAtSize(companyName, nameSize);
  const gap = 12;
  const lockupW = logoW + gap + companyTextW;
  const lockupStartX = cx - lockupW / 2;
  const headerTop = 52;

  page.drawImage(bundle.logoImage, {
    x: lockupStartX,
    y: CERT_HEIGHT - (headerTop + logoH),
    width: logoW,
    height: logoH,
  });
  page.drawText(companyName, {
    x: lockupStartX + logoW + gap,
    y: CERT_HEIGHT - (headerTop + 20),
    size: nameSize,
    font: bundle.montBold,
    color: hexToRgb(BRAND_COLORS.navyText),
  });
  page.drawText(websiteDisplay, {
    x: lockupStartX + logoW + gap,
    y: CERT_HEIGHT - (headerTop + 34),
    size: 8.6,
    font: bundle.montMedium,
    color: hexToRgb(BRAND_COLORS.nameBlue),
  });

  // 9. CERTIFICATE Heading
  drawTrackedTextCentered(
    page,
    "CERTIFICATE",
    cx,
    144,
    bundle.cinzelBold,
    46,
    hexToRgb(BRAND_COLORS.navyText),
    6
  );

  // OF ACHIEVEMENT + Flanking Metallic Rules
  const subW = drawTrackedTextCentered(
    page,
    certType,
    cx,
    172,
    bundle.montBold,
    10.8,
    hexToRgb(rank.accentDark),
    3.6
  );
  const ruleLineY = CERT_HEIGHT - 168.5;
  const ruleGap = 16;
  const ruleLen = 78;
  page.drawLine({
    start: { x: cx - subW / 2 - ruleGap - ruleLen, y: ruleLineY },
    end: { x: cx - subW / 2 - ruleGap, y: ruleLineY },
    thickness: 1.5,
    color: hexToRgb(rank.accentPrimary),
  });
  page.drawLine({
    start: { x: cx + subW / 2 + ruleGap, y: ruleLineY },
    end: { x: cx + subW / 2 + ruleGap + ruleLen, y: ruleLineY },
    thickness: 1.5,
    color: hexToRgb(rank.accentPrimary),
  });

  // 10. Presentation Lead-in
  drawTrackedTextCentered(
    page,
    "This certificate is proudly presented to",
    cx,
    208,
    bundle.montMedium,
    9.8,
    hexToRgb(BRAND_COLORS.mutedText),
    0.2
  );

  // 11. Recipient Name (Executive Playfair Display Bold serif in Royal Blue, auto-scaled)
  const recipientFontSize = fitFontSize(
    data.recipientName,
    bundle.playfairBold,
    34,
    20,
    475
  );
  drawTrackedTextCentered(
    page,
    data.recipientName,
    cx,
    260,
    bundle.playfairBold,
    recipientFontSize,
    hexToRgb(BRAND_COLORS.nameBlue),
    0.4
  );

  // Horizontal accent rule beneath name
  page.drawLine({
    start: { x: cx - 178, y: CERT_HEIGHT - 278 },
    end: { x: cx + 178, y: CERT_HEIGHT - 278 },
    thickness: 1.4,
    color: hexToRgb(rank.accentPrimary),
  });

  // 12. Course / Training / Project Topic
  drawTrackedTextCentered(
    page,
    "for successfully completing",
    cx,
    304,
    bundle.montMedium,
    9.6,
    hexToRgb(BRAND_COLORS.mutedText),
    0.2
  );

  const topicLines = wrapText(data.courseTopic, bundle.montBold, 15, 490);
  const topicFontSize =
    topicLines.length > 2
      ? 12
      : topicLines.length === 2
        ? 13.5
        : fitFontSize(data.courseTopic, bundle.montBold, 15.5, 11.5, 490);
  const finalTopicLines = wrapText(
    data.courseTopic,
    bundle.montBold,
    topicFontSize,
    490
  ).slice(0, 2);

  let topicY = 329;
  for (const line of finalTopicLines) {
    drawTrackedTextCentered(
      page,
      line,
      cx,
      topicY,
      bundle.montBold,
      topicFontSize,
      hexToRgb(BRAND_COLORS.navyText),
      0.1
    );
    topicY += topicFontSize + 4;
  }

  // 13. Tasteful Rank Achievement Badge Pill (keeps original identity clean)
  let descStartY = topicY + 20;
  if (data.showRankBadge !== false) {
    const badgeLabel = `${rank.shortLabel} ACHIEVEMENT`;
    const badgeFontSize = 7.4;
    const badgeTextW =
      Array.from(badgeLabel).reduce(
        (acc, ch) => acc + bundle.montBold.widthOfTextAtSize(ch, badgeFontSize),
        0
      ) +
      (badgeLabel.length - 1) * 1.4;
    const badgeW = badgeTextW + 30;
    const badgeH = 18;
    const badgeTop = topicY + 4;

    page.drawRectangle({
      x: cx - badgeW / 2,
      y: CERT_HEIGHT - (badgeTop + badgeH),
      width: badgeW,
      height: badgeH,
      color: hexToRgb(rank.badgeBg),
      borderColor: hexToRgb(rank.badgeBorder),
      borderWidth: 0.9,
    });
    // Small star accent on left side of badge
    const miniStar = buildStarPath(cx - badgeW / 2 + 10, badgeTop + badgeH / 2, 4.2, 1.8);
    drawTopLeftSvg(page, miniStar, hexToRgb(rank.accentPrimary));

    drawTrackedTextCentered(
      page,
      badgeLabel,
      cx + 4,
      badgeTop + 11.7,
      bundle.montBold,
      badgeFontSize,
      hexToRgb(rank.badgeText),
      1.4
    );

    descStartY = badgeTop + badgeH + 22;
  }

  // 14. Certificate Description Paragraph
  const descFontSize = 8.7;
  const descLines = wrapText(description, bundle.montRegular, descFontSize, 495).slice(
    0,
    5
  );
  let curY = descStartY;
  for (const line of descLines) {
    const w = bundle.montRegular.widthOfTextAtSize(line, descFontSize);
    page.drawText(line, {
      x: cx - w / 2,
      y: CERT_HEIGHT - curY,
      size: descFontSize,
      font: bundle.montRegular,
      color: hexToRgb(BRAND_COLORS.mutedText),
    });
    curY += 13.6;
  }

  // 15. Bottom Date & Signatory Footer Columns
  const leftColX = 358;
  const rightColX = 682;
  const lineTop = 504;
  const halfLine = 78;

  // Left: Date value
  drawTrackedTextCentered(
    page,
    displayDate,
    leftColX,
    lineTop - 11,
    bundle.montBold,
    11.5,
    hexToRgb(BRAND_COLORS.navyText),
    0.1
  );
  page.drawLine({
    start: { x: leftColX - halfLine, y: CERT_HEIGHT - lineTop },
    end: { x: leftColX + halfLine, y: CERT_HEIGHT - lineTop },
    thickness: 0.9,
    color: hexToRgb("#3A557A"),
  });
  drawTrackedTextCentered(
    page,
    "Date of Issue",
    leftColX,
    lineTop + 16,
    bundle.montSemiBold,
    8.8,
    hexToRgb(BRAND_COLORS.navyText),
    0.1
  );
  drawTrackedTextCentered(
    page,
    certNoLabel,
    leftColX,
    lineTop + 30,
    bundle.montRegular,
    7.8,
    hexToRgb("#64748B"),
    0.2
  );

  // Right: Handwritten signature above signatory line + Signatory Name & Designation
  const sigMaxH = 38;
  const sigW = (bundle.signatureImage.width / bundle.signatureImage.height) * sigMaxH;
  page.drawImage(bundle.signatureImage, {
    x: rightColX - sigW / 2,
    y: CERT_HEIGHT - (lineTop - 3),
    width: sigW,
    height: sigMaxH,
  });
  page.drawLine({
    start: { x: rightColX - halfLine, y: CERT_HEIGHT - lineTop },
    end: { x: rightColX + halfLine, y: CERT_HEIGHT - lineTop },
    thickness: 0.9,
    color: hexToRgb("#3A557A"),
  });
  drawTrackedTextCentered(
    page,
    signatoryName,
    rightColX,
    lineTop + 16,
    bundle.montSemiBold,
    9.2,
    hexToRgb(BRAND_COLORS.navyText),
    0.1
  );
  drawTrackedTextCentered(
    page,
    signatoryDesignation,
    rightColX,
    lineTop + 30,
    bundle.montRegular,
    7.8,
    hexToRgb("#64748B"),
    0.2
  );
}

export async function generateCertificatePdfBytes(
  data: CertificateRenderData
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(
    `Rivexta Certificate - ${data.certificateNumber ?? "Draft"} - ${data.recipientName}`
  );
  pdfDoc.setAuthor("Rivexta Technologies LLP");
  pdfDoc.setSubject(data.courseTopic);
  pdfDoc.setCreator("Rivexta Smart Certificate Platform");

  const bundle = await prepareEmbeddedBundle(pdfDoc, data.logoUrl);
  await renderCertificatePage(pdfDoc, bundle, data);
  return await pdfDoc.save();
}

export async function generateCombinedPdfBytes(
  items: CertificateRenderData[]
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(`Rivexta Certificates Batch (${items.length})`);
  pdfDoc.setAuthor("Rivexta Technologies LLP");
  pdfDoc.setCreator("Rivexta Smart Certificate Platform");

  const bundle = await prepareEmbeddedBundle(pdfDoc, items[0]?.logoUrl);
  for (const item of items) {
    await renderCertificatePage(pdfDoc, bundle, item);
  }
  return await pdfDoc.save();
}

export async function generateCertificatesZipBuffer(
  items: CertificateRenderData[]
): Promise<Buffer> {
  const zip = new JSZip();
  for (const item of items) {
    const pdfBytes = await generateCertificatePdfBytes(item);
    const certNum = item.certificateNumber ?? "CERT";
    const fileName = `Rivexta_${certNum}_${sanitizeFilename(item.recipientName)}_${item.achievementRank}.pdf`;
    zip.file(fileName, pdfBytes);
  }
  return await zip.generateAsync({
    type: "nodebuffer",
    compression: "DEFLATE",
    compressionOptions: { level: 6 },
  });
}
