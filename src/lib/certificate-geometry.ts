/**
 * Shared A4 Landscape coordinate system & vector SVG paths
 * Origin: top-left (0, 0), dimensions: 841.89 x 595.28 pt
 * Used identically by BOTH <CertificateCanvas /> (browser preview)
 * and pdf-generator.ts (native vector PDF output).
 */
export const CERT_WIDTH = 841.89;
export const CERT_HEIGHT = 595.28;

// Exact curves faithful to the official Rivexta certificate template
export const CERT_PATHS = {
  // Light blue outer wave bordering the left panel
  leftLightBlueRibbon:
    "M 0 0 L 222 0 C 172 95 162 175 190 278 C 218 380 215 478 166 595.28 L 0 595.28 Z",

  // Royal blue middle wave bordering the left panel
  leftRoyalBlueRibbon:
    "M 0 0 L 204 0 C 156 96 146 176 174 278 C 202 380 198 478 150 595.28 L 0 595.28 Z",

  // Thin metallic accent wave lining the edge of the navy panel
  leftAccentTrim:
    "M 0 0 L 188 0 C 142 96 132 176 160 278 C 188 380 183 478 136 595.28 L 0 595.28 Z",

  // Deep navy left side panel
  leftNavyPanel:
    "M 0 0 L 182 0 C 136 96 126 176 154 278 C 182 380 177 478 130 595.28 L 0 595.28 Z",

  // Top-right deep navy corner wedge
  topRightNavyCorner:
    "M 744 0 L 841.89 0 L 841.89 96 C 818 52 786 20 744 0 Z",

  // Top-right thin metallic accent curve sweeping outside the navy wedge
  topRightAccentCurve:
    "M 720 0 C 774 18 818 62 841.89 116 L 841.89 124 C 814 66 770 22 710 0 Z",

  // Bottom-right outer light blue ribbon
  bottomRightLightBlue:
    "M 632 595.28 C 722 572 798 518 841.89 418 L 841.89 595.28 Z",

  // Bottom-right middle royal blue ribbon
  bottomRightRoyalBlue:
    "M 678 595.28 C 756 572 812 522 841.89 452 L 841.89 595.28 Z",

  // Bottom-right inner deep navy corner
  bottomRightNavy:
    "M 738 595.28 C 790 578 824 544 841.89 496 L 841.89 595.28 Z",
};

export const MEDAL_CENTER = { x: 82, y: 146 };

// Build a clean 5-pointed star SVG path in top-left coordinate system
export function buildStarPath(
  cx: number,
  cy: number,
  outerR: number,
  innerR: number
): string {
  const points: string[] = [];
  for (let i = 0; i < 10; i++) {
    const angle = (-90 + i * 36) * (Math.PI / 180);
    const r = i % 2 === 0 ? outerR : innerR;
    const x = cx + r * Math.cos(angle);
    const y = cy + r * Math.sin(angle);
    points.push(`${i === 0 ? "M" : "L"} ${x.toFixed(2)} ${y.toFixed(2)}`);
  }
  points.push("Z");
  return points.join(" ");
}

// Ribbon tail paths attached beneath the circular medal
export function buildMedalRibbons(cx: number, cy: number) {
  return {
    leftTail: `M ${cx - 29} ${cy + 30} L ${cx - 4} ${cy + 30} L ${cx - 4} ${cy + 108} L ${cx - 19} ${cy + 94} L ${cx - 34} ${cy + 108} Z`,
    centerTail: `M ${cx - 12} ${cy + 34} L ${cx + 12} ${cy + 34} L ${cx + 12} ${cy + 114} L ${cx} ${cy + 100} L ${cx - 12} ${cy + 114} Z`,
    rightTail: `M ${cx + 4} ${cy + 30} L ${cx + 29} ${cy + 30} L ${cx + 34} ${cy + 108} L ${cx + 19} ${cy + 94} L ${cx + 4} ${cy + 108} Z`,
  };
}

// Small decorative beaded dots around the medal outer ring
export function buildMedalBeads(cx: number, cy: number, radius: number, count = 28) {
  const beads: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    beads.push({
      x: cx + Math.cos(angle) * radius,
      y: cy + Math.sin(angle) * radius,
    });
  }
  return beads;
}
