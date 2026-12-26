/**
 * Real shadows of everything close by. Houses, trees, walls and poles are drawn from the sun's side into two depth
 * pictures: a sharp one around the camera with all of them, and a wide one with only the houses. Nothing in them
 * moves, so each is redrawn only once the view has moved on a little. Every surface then asks whether something
 * stands between it and the sun. The jet moves every frame and has a small picture of its own (sky.ts).
 */

import { DepthTexture, GreaterEqualCompare, LessEqualCompare, LinearFilter, Matrix4, OrthographicCamera, RedFormat, Scene, UnsignedIntType, Vector3, WebGLRenderTarget, type IUniform, type Mesh, type WebGLRenderer } from "three";

export interface ShadeQuality {
  /** Pixels across each picture, and how far each reaches from its middle, in metres. */
  px: number;
  near: number;
  wide: number;
}

/** Shapes drawn from the sun's side; `near` ones only close by, `wide` ones also far out. */
export interface Casters {
  near: Mesh[];
  wide?: Mesh[];
}

/** Needs uSunDir from AIR_GLSL before it. */
export const SHADE_GLSL = /* glsl */ `
uniform highp sampler2DShadow uShade;
uniform highp mat4 uShadeNear, uShadeWide;
uniform float uShadeTexel, uShadeTrees;
/** Sunlight left at a point, and how far houses and (near) trees, walls and poles have been counted. */
struct Cast { float sun; float houses; float near; };
float shadeTaps(vec3 q) {
  q.z = clamp(q.z, 0.0, 1.0);
  vec2 t = vec2(uShadeTexel * 0.5, uShadeTexel);
  return (texture(uShade, q + vec3(-0.4, -1.1, 0.0) * t.xyy) + texture(uShade, q + vec3(1.1, -0.4, 0.0) * t.xyy)
    + texture(uShade, q + vec3(0.4, 1.1, 0.0) * t.xyy) + texture(uShade, q + vec3(-1.1, 0.4, 0.0) * t.xyy)) * 0.25;
}
/** \`lift\` moves the point towards the sun, so a surface never shades itself. */
Cast castOn(vec3 at, float lift) {
  Cast c = Cast(1.0, 0.0, 0.0);
  vec3 q = (uShadeWide * vec4(at + uSunDir * (lift + 0.9), 1.0)).xyz;
  vec2 rim = abs(vec2(q.x * 4.0 - 3.0, q.y * 2.0 - 1.0));
  c.houses = 1.0 - smoothstep(0.85, 0.98, max(rim.x, rim.y));
  if (c.houses <= 0.0) return c;
  vec3 s = (uShadeNear * vec4(at + uSunDir * lift, 1.0)).xyz;
  rim = abs(vec2(s.x * 4.0 - 1.0, s.y * 2.0 - 1.0));
  c.near = 1.0 - smoothstep(0.85, 0.97, max(rim.x, rim.y));
  if (c.near < 1.0) c.sun = mix(1.0, shadeTaps(q), c.houses);
  if (c.near > 0.0) c.sun = mix(c.sun, shadeTaps(s), c.near);
  return c;
}
`;

/** For shapes that only need their outline. WebGL insists on some colour, though nobody looks at it. */
export const DEPTH_FRAG = "precision mediump float; out vec4 outColor; void main() { outColor = vec4(1.0); }";

export function createShade(renderer: WebGLRenderer, shared: Record<string, IUniform>, { px, near, wide }: ShadeQuality) {
  const depth = new DepthTexture(px * 2, px, UnsignedIntType);
  depth.minFilter = depth.magFilter = LinearFilter;
  depth.compareFunction = renderer.capabilities.reversedDepthBuffer ? GreaterEqualCompare : LessEqualCompare;
  const target = new WebGLRenderTarget(px * 2, px, { format: RedFormat, depthTexture: depth });
  target.scissorTest = true;
  shared.uShade.value = depth;
  shared.uShadeTexel.value = 1 / px;

  const levels = [
    { half: near, scene: new Scene(), matrix: shared.uShadeNear.value as Matrix4, left: 0 },
    { half: wide, scene: new Scene(), matrix: shared.uShadeWide.value as Matrix4, left: 1 },
  ].map((level) => ({ ...level, camera: new OrthographicCamera(), at: new Vector3(Infinity, 0, 0), sun: new Vector3() }));
  const right = new Vector3();
  const up = new Vector3();
  const spot = new Vector3();
  const fit = new Matrix4();
  let stale = true;

  return {
    add({ near: close, wide: far = [] }: Casters) {
      levels[0].scene.add(...close);
      if (far.length) levels[1].scene.add(...far);
    },
    /** Something close by changed place, such as a new set of trees. */
    refresh: () => (stale = true),
    update(eye: Vector3, look: Vector3, ground: (x: number, z: number) => number) {
      const sun: Vector3 = shared.uSunDir.value;
      const level_ = Math.hypot(look.x, look.z) || 1;
      levels.forEach((level, i) => {
        const { half, camera, at } = level;
        // Mostly ahead of the camera, where you look.
        spot.set(eye.x + (look.x / level_) * half * 0.6, 0, eye.z + (look.z / level_) * half * 0.6);
        const moved = Math.max(Math.abs(spot.x - at.x), Math.abs(spot.z - at.z)) > half * 0.1;
        if (!moved && level.sun.equals(sun) && !(stale && i === 0)) return;
        level.sun.copy(sun);
        at.copy(spot);
        spot.y = ground(spot.x, spot.z);
        right.set(sun.z, 0, -sun.x).normalize();
        up.crossVectors(sun, right);
        // From the sun, flat ground looks squashed, so the picture is drawn less tall and gains sharpness.
        const tall = half * sun.y + 45;
        // Whole-pixel steps keep the edges of shadows from crawling as the picture moves along.
        const [stepX, stepY] = [(half * 2) / px, (tall * 2) / px];
        const x = spot.dot(right);
        const y = spot.dot(up);
        spot.addScaledVector(right, Math.round(x / stepX) * stepX - x).addScaledVector(up, Math.round(y / stepY) * stepY - y);
        const deep = half + 300;
        Object.assign(camera, { left: -half, right: half, top: tall, bottom: -tall, near: 1, far: deep * 2 });
        camera.updateProjectionMatrix();
        camera.up.copy(up);
        camera.position.copy(spot).addScaledVector(sun, deep);
        camera.lookAt(spot);
        target.viewport.set(level.left * px, 0, px, px);
        target.scissor.copy(target.viewport);
        const before = renderer.getRenderTarget();
        renderer.setRenderTarget(target);
        renderer.render(level.scene, camera);
        renderer.setRenderTarget(before);
        const squeeze = camera.reversedDepth ? [1, 0] : [0.5, 0.5];
        fit.set(0.25, 0, 0, 0.25 + level.left * 0.5, 0, 0.5, 0, 0.5, 0, 0, squeeze[0], squeeze[1], 0, 0, 0, 1);
        level.matrix.copy(fit).multiply(camera.projectionMatrix).multiply(camera.matrixWorldInverse);
      });
      stale = false;
    },
    dispose() {
      depth.dispose();
      target.dispose();
    },
  };
}
