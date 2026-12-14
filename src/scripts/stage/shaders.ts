/** GLSL shaders for the work stage point cloud. */

export const pointVertex = /* glsl */ `
  attribute float aRole;
  attribute float aOrder;
  uniform float uPixelRatio, uScale, uTime, uWave, uLens, uAspect;
  uniform vec2 uPointer;
  uniform vec3 uPaper, uMuted, uInk, uAccent;
  varying vec3 vColor;

  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;

    float unit = clamp(aRole, 0.0, 1.0);
    float core = clamp(aRole - 1.0, 0.0, 1.0);
    vec3 c = mix(uMuted, uInk, unit);
    c = mix(c, uAccent, core);

    // The activity wave: work moving through the system in its real order.
    float wave = uWave * smoothstep(0.055, 0.0, abs(fract(uTime * 0.08) - aOrder)) * unit * (1.0 - core);
    c = mix(c, uAccent, wave);

    // Depth: farther points sink toward the paper, so the cloud reads as a solid.
    float depth = smoothstep(3.6, 6.8, -mv.z);
    vColor = mix(c, uPaper, depth * 0.32);

    // The lens: the part of the system under the pointer comes forward, so you can read it closely.
    vec2 toPointer = (gl_Position.xy / gl_Position.w - uPointer) * vec2(uAspect, 1.0);
    float lens = uLens * smoothstep(0.34, 0.0, length(toPointer));
    vColor = mix(vColor, mix(uInk, uAccent, max(unit, core)), lens * 0.85);

    float size = (2.75 + 0.75 * unit + 1.0 * core + 2.0 * wave) * uScale * (1.0 + lens * 0.9);
    gl_PointSize = min(size * uPixelRatio * (5.0 / -mv.z), 16.0 * uPixelRatio);
  }
`;

export const discFragment = /* glsl */ `
  varying vec3 vColor;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = 1.0 - smoothstep(0.36, 0.5, d);
    if (a < 0.01) discard;
    gl_FragColor = vec4(vColor, a);
  }
`;
