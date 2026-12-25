/** GLSL for the work stage: points of light over dark water. */

export const pointVertex = /* glsl */ `
  attribute float aRole, aOrder, aTone;
  uniform float uPixelRatio, uScale, uTime, uSweep, uFocus, uMirror, uFloor, uLens, uAspect;
  uniform vec2 uPointer;
  uniform vec3 uMuted, uInk, uAccent;
  varying vec3 vColor;
  varying float vAlpha, vSoft;

  void main() {
    vec3 p = position;
    // Below the waterline the same points are drawn again, upside down and stirred.
    float sunk = 0.0;
    if (uMirror > 0.5) {
      sunk = max(0.0, p.y - uFloor);
      p.y = uFloor - sunk;
      p.x += sin(p.y * 21.0 + uTime * 1.1 + p.z * 5.0) * 0.022 * (0.4 + sunk);
    }
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;

    float unit = clamp(aRole, 0.0, 1.0);
    float core = clamp(aRole - 1.0, 0.0, 1.0);

    // Work passes through: a bright front with a tail, in the order the system really runs.
    float behind = uSweep - aOrder;
    float pulse = behind < 0.0 ? smoothstep(-0.018, 0.0, behind) : exp(-behind * 15.0);
    pulse *= 0.3 + 0.7 * max(unit, core);

    vec3 c = mix(mix(uMuted, uInk, unit), uAccent, core);
    c = mix(c, mix(uAccent, uInk, 0.35), pulse * 0.85);
    vColor = c;

    // The part under the pointer brightens.
    vec2 toPointer = (gl_Position.xy / gl_Position.w - uPointer) * vec2(uAspect, 1.0);
    float lens = uLens * smoothstep(0.42, 0.0, length(toPointer));

    // Focus: what sits away from the focal plane spreads out and thins.
    float blur = min(1.0, abs(-mv.z - uFocus) * 0.42);
    blur *= blur;
    float glow = pulse * 0.9 + core * 0.12;
    float size = (1.75 + 0.45 * unit + 0.5 * core) * uScale;
    float spread = 1.0 + blur * 2.6 + glow * 2.4;
    vSoft = clamp(blur * 1.2 + glow, 0.0, 1.0);
    vAlpha = aTone * (0.76 + 0.12 * unit + 0.12 * core) * (1.0 + pulse * 1.3 + lens * 0.8) / (1.0 + blur * 5.0);
    if (uMirror > 0.5) vAlpha *= 0.42 * exp(-sunk * 1.9);
    gl_PointSize = min(size * spread * uPixelRatio * (uFocus / -mv.z), 26.0 * uPixelRatio);
  }
`;

export const pointFragment = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha, vSoft;

  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    if (d > 1.0) discard;
    // In focus a point is a crisp bead; lit or out of focus it is a bead inside its own glow.
    float bead = 1.0 - smoothstep(0.62, 1.0, d);
    float halo = exp(-d * d * 26.0) + 0.16 * exp(-d * d * 4.5) * (1.0 - d);
    gl_FragColor = vec4(vColor, min(1.0, vAlpha * mix(bead, halo, vSoft)));
  }
`;
