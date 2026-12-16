/**
 * Detects software WebGL rasterizers and monitors frame render CPU time so
 * software-rendered environments render one crisp static frame instead of
 * blocking the main thread with continuous software rasterization.
 */

const SOFTWARE_RASTERIZER_RE = /swiftshader|llvmpipe|software|microsoft basic render driver/i;
const SLOW_FRAME_MS = 45;
const CONSECUTIVE_SLOW_LIMIT = 1;

interface SchedulerWithYield {
  yield?: () => Promise<void>;
}

/** Yields to the browser main thread so pending input and paint can run between setup chunks. */
export async function yieldToMain(): Promise<void> {
  const sched = (globalThis as { scheduler?: SchedulerWithYield }).scheduler;
  if (sched && typeof sched.yield === "function") {
    await sched.yield();
    return;
  }
  await new Promise<void>((resolve) => setTimeout(resolve, 0));
}

export interface WebGLFrameGuard {
  isStaticOnly(): boolean;
  measure(render: () => void): number;
  recordFrame(renderMs: number): boolean;
}

export function isSoftwareWebGL(
  gl: WebGLRenderingContext | WebGL2RenderingContext | null,
): boolean {
  if (!gl) return false;
  const debugInfo = gl.getExtension("WEBGL_debug_renderer_info");
  const unmasked = debugInfo ? gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) : null;
  const rendererName = String(unmasked || gl.getParameter(gl.RENDERER) || "");
  return SOFTWARE_RASTERIZER_RE.test(rendererName);
}

export function createWebGLFrameGuard(
  gl: WebGLRenderingContext | WebGL2RenderingContext | null,
): WebGLFrameGuard {
  let staticOnly = isSoftwareWebGL(gl);
  let slowFrames = 0;

  return {
    isStaticOnly: () => staticOnly,
    measure(render: () => void): number {
      const start = performance.now();
      render();
      return performance.now() - start;
    },
    recordFrame(renderMs: number): boolean {
      if (staticOnly) return true;
      slowFrames = renderMs > SLOW_FRAME_MS ? slowFrames + 1 : 0;
      if (slowFrames >= CONSECUTIVE_SLOW_LIMIT) {
        staticOnly = true;
      }
      return staticOnly;
    },
  };
}
