interface Box { left: number; top: number; right: number; bottom: number }

const RADIUS = 34;
const ease = (t: number) => {
  const x = Math.min(Math.max(t, 0), 1);
  return x < 0.5 ? 4 * x ** 3 : 1 - (2 - 2 * x) ** 3 / 2;
};

/**
 * An SVG path that opens from `box` (t = 0) to a `width` by `height` screen (t = 1). The middle of each side
 * runs ahead of its corners, so the edge swells and settles like water.
 */
export function outline(box: Box, width: number, height: number, t: number): string {
  const corner = ease((t - 0.16) / 0.84);
  const middle = ease(t / 0.84);
  const at = (from: number, to: number, part: number) => from + (to - from) * part;
  const side = (from: number, to: number) => {
    const edge = at(from, to, corner);
    // A curve whose two handles sit this far out passes through `middle` half way along.
    return [edge, edge + (at(from, to, middle) - edge) * (4 / 3)];
  };
  const [l, lOut] = side(box.left, 0);
  const [t0, tOut] = side(box.top, 0);
  const [r, rOut] = side(box.right, width);
  const [b, bOut] = side(box.bottom, height);
  const k = RADIUS * (1 - corner);
  const [w, h] = [(r - l) * 0.3, (b - t0) * 0.3];
  const points: (string | number)[] = [
    "M", l + k, t0,
    "C", l + w, tOut, r - w, tOut, r - k, t0, "Q", r, t0, r, t0 + k,
    "C", rOut, t0 + h, rOut, b - h, r, b - k, "Q", r, b, r - k, b,
    "C", r - w, bOut, l + w, bOut, l + k, b, "Q", l, b, l, b - k,
    "C", lOut, b - h, lOut, t0 + h, l, t0 + k, "Q", l, t0, l + k, t0,
    "Z",
  ];
  return points.map((p) => (typeof p === "number" ? p.toFixed(1) : p)).join(" ");
}
