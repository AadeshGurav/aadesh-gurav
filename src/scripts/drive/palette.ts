/**
 * Shared colour palette definitions converting CSS OKLCH-probed RGB triples to Three.js colors.
 */

import { Color } from "three";

export type RGB = [number, number, number];

export interface DrivePalette {
  paper: RGB;
  paper2: RGB;
  muted: RGB;
  ink: RGB;
  accent: RGB;
  error: RGB;
}

export interface ThreeDriveColors {
  paper: Color;
  paper2: Color;
  muted: Color;
  ink: Color;
  accent: Color;
  error: Color;
}

export const FALLBACK_DRIVE_PALETTE: DrivePalette = {
  paper: [0.043, 0.102, 0.133],
  paper2: [0.068, 0.138, 0.175],
  muted: [0.561, 0.643, 0.682],
  ink: [0.922, 0.902, 0.867],
  accent: [0.89, 0.502, 0.302],
  error: [0.82, 0.34, 0.28],
};

export function toThreeColors(palette: DrivePalette): ThreeDriveColors {
  return {
    paper: new Color(...palette.paper),
    paper2: new Color(...palette.paper2),
    muted: new Color(...palette.muted),
    ink: new Color(...palette.ink),
    accent: new Color(...palette.accent),
    error: new Color(...palette.error),
  };
}
