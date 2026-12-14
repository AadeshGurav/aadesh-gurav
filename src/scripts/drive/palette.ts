/**
 * Shared colour palette definitions converting CSS OKLCH-probed sRGB triples
 * to linear-space Three.js colors matching the portfolio's Konkan aesthetic.
 */

import { Color, SRGBColorSpace } from "three";

export type RGB = [number, number, number];

export interface DrivePalette {
  paper: RGB;
  paper2: RGB;
  paper3?: RGB;
  muted: RGB;
  ink: RGB;
  accent: RGB;
  error: RGB;
}

export interface ThreeDriveColors {
  paper: Color;
  paper2: Color;
  paper3: Color;
  muted: Color;
  ink: Color;
  accent: Color;
  error: Color;
  deepSea: Color;
  horizonGlow: Color;
  lateriteGlow: Color;
  creamLine: Color;
}

export const FALLBACK_DRIVE_PALETTE: DrivePalette = {
  paper: [0.043, 0.102, 0.133],
  paper2: [0.068, 0.138, 0.175],
  paper3: [0.098, 0.18, 0.224],
  muted: [0.561, 0.643, 0.682],
  ink: [0.922, 0.902, 0.867],
  accent: [0.89, 0.502, 0.302],
  error: [0.82, 0.34, 0.28],
};

function toLinear(rgb: RGB): Color {
  return new Color().setRGB(rgb[0], rgb[1], rgb[2], SRGBColorSpace);
}

/** Reads `:root` CSS colour tokens into normalized sRGB triples. */
export function readDrivePalette(): DrivePalette {
  if (typeof document === "undefined") return FALLBACK_DRIVE_PALETTE;
  const probe = document.createElement("canvas").getContext("2d", {
    willReadFrequently: true,
  });
  if (!probe) return FALLBACK_DRIVE_PALETTE;
  const styles = getComputedStyle(document.documentElement);

  const readToken = (token: string, fallback: RGB): RGB => {
    const raw = styles.getPropertyValue(token).trim();
    if (!raw) return fallback;
    probe.fillStyle = "#000";
    probe.fillStyle = raw;
    probe.fillRect(0, 0, 1, 1);
    const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
    return [r / 255, g / 255, b / 255];
  };

  return {
    paper: readToken("--color-paper", FALLBACK_DRIVE_PALETTE.paper),
    paper2: readToken("--color-paper-2", FALLBACK_DRIVE_PALETTE.paper2),
    paper3: readToken("--color-paper-3", FALLBACK_DRIVE_PALETTE.paper3 ?? [0.098, 0.18, 0.224]),
    muted: readToken("--color-muted", FALLBACK_DRIVE_PALETTE.muted),
    ink: readToken("--color-ink", FALLBACK_DRIVE_PALETTE.ink),
    accent: readToken("--color-accent", FALLBACK_DRIVE_PALETTE.accent),
    error: readToken("--color-error", FALLBACK_DRIVE_PALETTE.error),
  };
}

export function toThreeColors(palette: DrivePalette): ThreeDriveColors {
  const paper = toLinear(palette.paper);
  const paper2 = toLinear(palette.paper2);
  const paper3 = palette.paper3
    ? toLinear(palette.paper3)
    : paper2.clone().lerp(toLinear(palette.muted), 0.16);
  const muted = toLinear(palette.muted);
  const ink = toLinear(palette.ink);
  const accent = toLinear(palette.accent);
  const error = toLinear(palette.error);

  const deepSea = paper.clone().multiplyScalar(0.62);
  const horizonGlow = paper2.clone().lerp(accent, 0.34);
  const lateriteGlow = accent.clone().lerp(ink, 0.22).multiplyScalar(1.18);
  const creamLine = ink.clone().lerp(muted, 0.16);

  return {
    paper,
    paper2,
    paper3,
    muted,
    ink,
    accent,
    error,
    deepSea,
    horizonGlow,
    lateriteGlow,
    creamLine,
  };
}
