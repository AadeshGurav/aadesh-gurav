/**
 * Applied AI formations:
 *   autoballooning: CAD drawing -> overlapping 1536px tile grid -> dual Vision-LLM check -> human approval -> CMM output
 *   rag:            document chunks -> local retrieval & context assembly -> local Ollama LLM -> grounded summary
 */
import {
  Builder, addVec, fibonacciSphere, line, rectYZ, seeded,
  type Formation, type PartLabel, type Vec,
} from "./primitives.ts";

/** SSK Auto-Ballooning: CAD sheet -> 1536px overlapping tiles -> Claude <-> Gemini (<0.7) -> Human approval -> CMM. */
export function autoballooning(): Formation {
  const rand = seeded(1536);
  const b = new Builder();

  // 1. Entry CAD / engineering drawing sheet with part contours and title block.
  rectYZ(b, -1.65, 0, 0, 1.56, 1.16, 42, 0, 0.04);
  rectYZ(b, -1.65, -0.4, 0.44, 0.62, 0.28, 16, 0, 0.08);
  for (let k = 0; k < 160; k++) {
    const a = (k / 160) * Math.PI * 2;
    const r = k % 2 === 0 ? 0.34 : 0.17;
    b.add([-1.65, Math.cos(a) * r + 0.06, Math.sin(a) * r - 0.12], 0.1 + (k / 160) * 0.06, 1);
  }
  for (let k = 0; k < 80; k++) {
    b.add([-1.65, (rand() - 0.5) * 0.85, (rand() - 0.5) * 1.1], 0.12, 1);
  }

  // Flow from drawing sheet into the 1536px tile grid.
  [-0.38, 0, 0.38].forEach((y) => line(b, [-1.52, y, 0], [-0.94, y, 0], 34, 1, 0.16, 0.22));

  // 2. Overlapping 1536px tile grid (3x3 tiles staggered in X so overlap reads in 3D).
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const idx = r * 3 + c;
      const ord = 0.23 + (idx / 8) * 0.17;
      const tx = -0.86 + ((r + c) % 2) * 0.08;
      const ty = (1 - r) * 0.42;
      const tz = (c - 1) * 0.48;
      rectYZ(b, tx, ty, tz, 0.58, 0.5, 13, 0, ord);
      for (let s = 0; s < 22; s++) {
        b.add([tx, ty + (rand() - 0.5) * 0.34, tz + (rand() - 0.5) * 0.4], ord + 0.02, 1);
      }
    }
  }

  // 3. Dual Vision-LLM cross-verification (Claude <-> Gemini when confidence < 0.7).
  const claudePos: Vec = [0.08, 0.5, 0];
  const geminiPos: Vec = [0.08, -0.5, 0];
  line(b, [-0.68, 0.25, 0], [-0.14, 0.48, 0], 55, 1, 0.42, 0.49);
  line(b, [-0.68, -0.25, 0], [-0.14, -0.48, 0], 55, 1, 0.46, 0.53);
  fibonacciSphere(190, 0.21).forEach((p) => b.add(addVec(claudePos, p), 0.52, 1));
  fibonacciSphere(190, 0.21).forEach((p) => b.add(addVec(geminiPos, p), 0.58, 1));

  // Cross-verification double helix between Claude and Gemini (<0.7 confidence escalation).
  for (let k = 0; k < 140; k++) {
    const t = k / 139;
    const y = 0.28 - t * 0.56;
    const a = t * Math.PI * 3;
    b.add([0.08 + Math.cos(a) * 0.08, y, Math.sin(a) * 0.08], 0.6 + t * 0.1, 1);
    b.add([0.08 - Math.cos(a) * 0.08, y, -Math.sin(a) * 0.08], 0.6 + (1 - t) * 0.1, 1);
  }

  // 4. Mandatory human approval core (role = 2).
  const approvalPos: Vec = [0.88, 0, 0];
  line(b, [0.28, 0.44, 0], [0.68, 0.14, 0], 50, 1, 0.72, 0.78);
  line(b, [0.28, -0.44, 0], [0.68, -0.14, 0], 50, 1, 0.72, 0.78);
  for (let k = 0; k < 180; k++) {
    const a = (k / 180) * Math.PI * 2;
    b.add([approvalPos[0], Math.cos(a) * 0.34, Math.sin(a) * 0.34], 0.82, 2);
  }
  fibonacciSphere(210, 0.15).forEach((p) => b.add(addVec(approvalPos, p), 0.84, 2));

  // 5. Inspection sheet & CMM coordinate output.
  line(b, [1.06, 0, 0], [1.46, 0, 0], 60, 1, 0.86, 0.9);
  rectYZ(b, 1.58, 0, 0, 0.96, 1.04, 30, 0, 0.92);
  for (let row = 0; row < 10; row++) {
    const y = 0.4 - row * 0.088;
    const ord = 0.92 + (row / 9) * 0.08;
    line(b, [1.58, y, -0.36], [1.58, y, 0.36], 18, 1, ord, ord);
  }
  return b.build();
}

/** Local Ollama RAG Document Assistant: chunks -> local retrieval -> air-gapped Ollama LLM -> summary output. */
export function rag(): Formation {
  const rand = seeded(11434);
  const b = new Builder();

  // 1. Source document sheets fanned in an arc on the left + peeled chunks.
  for (let d = 0; d < 5; d++) {
    const z = (d - 2) * 0.28;
    const x = -1.58 + Math.abs(d - 2) * 0.06;
    const y = (d - 2) * 0.08;
    rectYZ(b, x, y, z, 0.34, 0.56, 16, 0, 0.05 + d * 0.03);
    for (let c = 0; c < 48; c++) {
      b.add([
        x + 0.15 + rand() * 0.32,
        y + (rand() - 0.5) * 0.48,
        z + (rand() - 0.5) * 0.2,
      ], 0.12 + (c / 48) * 0.16, 1);
    }
  }

  // 2. Local retrieval lattice & context-assembly funnel.
  for (let ring = 0; ring < 4; ring++) {
    const x = -0.88 + ring * 0.2;
    const r = 0.62 - ring * 0.11;
    const ord = 0.3 + ring * 0.06;
    for (let k = 0; k < 64; k++) {
      const a = (k / 64) * Math.PI * 2;
      b.add([x, Math.cos(a) * r, Math.sin(a) * r], ord, 0);
    }
  }
  // Retrieved top-k context vectors converging into the prompt assembly stack.
  for (let k = 0; k < 240; k++) {
    const t = k / 239;
    const spread = (1 - t) * 0.42 + 0.08;
    b.add([-0.94 + t * 0.78, (rand() - 0.5) * spread, (rand() - 0.5) * spread], 0.32 + t * 0.24, 1);
  }

  // 3. Air-gapped local Ollama LLM core (zero cloud egress isolation boundary).
  const corePos: Vec = [0.42, 0, 0];
  for (let k = 0; k < 160; k++) {
    const a = (k / 160) * Math.PI * 2;
    b.add([corePos[0] + Math.cos(a) * 0.52, Math.sin(a) * 0.52, 0], 0.6, 0);
    b.add([corePos[0] + Math.cos(a) * 0.52, 0, Math.sin(a) * 0.52], 0.6, 0);
  }
  fibonacciSphere(260, 0.25).forEach((p) => b.add(addVec(corePos, p), 0.68, 2));
  fibonacciSphere(160, 0.12).forEach((p) => b.add(addVec(corePos, p), 0.74, 2));
  line(b, [-0.14, 0, 0], [0.16, 0, 0], 70, 1, 0.56, 0.64);

  // 4. Grounded answer & citation summary card.
  line(b, [0.68, 0, 0], [1.2, 0, 0], 80, 1, 0.78, 0.85);
  rectYZ(b, 1.46, 0, 0, 0.92, 0.98, 28, 0, 0.88);
  for (let row = 0; row < 9; row++) {
    const y = 0.34 - row * 0.085;
    const len = row % 3 === 2 ? 0.22 : 0.34;
    const ord = 0.88 + (row / 8) * 0.12;
    line(b, [1.46, y, -0.34], [1.46, y, -0.34 + len * 2], 20, 1, ord, ord);
  }
  return b.build();
}

export function aiSystemLabels(id: "autoballooning" | "rag"): PartLabel[] {
  switch (id) {
    case "autoballooning":
      return [
        { at: [-1.65, 0.72, 0], text: "CAD / engineering drawing" },
        { at: [-0.82, 0.8, 0], text: "1536px overlapping tile grid" },
        { at: [0.08, 0.82, 0], text: "Claude <-> Gemini check (<0.7)" },
        { at: [0.88, 0.44, 0], text: "Mandatory human approval" },
        { at: [1.58, -0.66, 0], text: "Inspection & CMM output" },
      ];
    case "rag":
      return [
        { at: [-1.45, 0.7, 0], text: "Local document chunks" },
        { at: [-0.56, -0.62, 0], text: "Local retrieval & context" },
        { at: [0.42, 0.62, 0], text: "Local Ollama LLM (offline)" },
        { at: [1.46, -0.6, 0], text: "Answer & citation summary" },
      ];
  }
}
