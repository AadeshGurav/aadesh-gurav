export interface CaseStudyMetric {
  value: string;
  label: string;
  caveat: string;
}

export interface CaseStudySection {
  id: string;
  eyebrow: string;
  title: string;
  paragraphs: string[];
  bullets?: string[];
  code?: string;
}

export const caseMetrics: CaseStudyMetric[] = [
  {
    value: "0.96 Precision · 0.88 Recall",
    label: "0.92 F1 (Early Evaluation)",
    caveat:
      "Measured across 4 hand-ballooned customer drawings (187 balloons; 1 complex drawing timed out in early runs) — not a universal production benchmark.",
  },
  {
    value: "800+ Automated Tests",
    label: "874 Python + 308 Playwright E2E",
    caveat:
      "Python backend tests run against mocked LLM gateways and Playwright E2E suites run against stubbed API routes.",
  },
  {
    value: "< 0.7 Cross-Model · HTTP 402 Cap",
    label: "Built-in Verification & Spend Gate",
    caveat:
      "Low-confidence items escalate between Claude and Gemini; monthly USD AI budgets fail closed before dispatch.",
  },
];

export const caseSections: CaseStudySection[] = [
  {
    id: "problem",
    eyebrow: "01 · Problem & Failure Modes",
    title: "Why single-shot vision-LLM calls fail on engineering drawings",
    paragraphs: [
      "Manufacturing quality engineers manually annotate ('balloon') every dimension, tolerance, GD&T frame, and surface finish on 2D engineering drawings before building AS9102 or PPAP inspection sheets. Sending a full engineering sheet to a vision-LLM in one prompt fails predictably: dense tolerances blur when downscaled, models invent bounding-box coordinates when asked for pixel locations, and unguarded retries burn API budget silently.",
      "Auto-Ballooning was engineered at SSK Innovations to treat vision-LLMs as bounded extractors inside a deterministic backend pipeline — never as an unverified source of truth.",
    ],
    bullets: [
      "No unanchored coordinates: models reference verified extracted text tokens rather than inventing pixel boxes.",
      "No single-model blind trust: low-confidence extractions automatically trigger an independent second model pass.",
      "No silent budget overrun or unattributed edits: RBAC, monthly USD spend caps, and append-only audit logs govern every run.",
    ],
  },
  {
    id: "ingestion",
    eyebrow: "02 · Multi-Format Drawing Ingestion",
    title: "PDF, OCR scans, DXF geometry, and DWG conversion",
    paragraphs: [
      "Customer drawings arrive in inconsistent formats — vector PDFs, scanned shop-floor sheets, native DXF CAD files, and proprietary DWG files. The ingestion layer normalizes each input into deterministic text tokens, bounding coordinates, and CAD metadata before any LLM prompt is constructed.",
    ],
    bullets: [
      "PDF & raster scans: extracts embedded PDF text/vector spans and falls back to Tesseract OCR on rasterized pages.",
      "CAD files: reads native DXF entities directly with ezdxf and converts DWG files to DXF via ezdwg.",
      "Normalized token store: assigns stable text_id identifiers and sheet coordinates persisted alongside MinIO object storage.",
    ],
  },
  {
    id: "tiling",
    eyebrow: "03 · Tiled VLM & Celery Chord Orchestration",
    title: "300 DPI rendering, overview mapping, and overlapping 1536px / 1024px tiles",
    paragraphs: [
      "To preserve fine tolerance callouts without exhausting context or blurring small fractions, drawings are rendered at 300 DPI and processed through a Celery chord pipeline. First, an overview pass maps the drawing layout under a strict LAYOUT_SCHEMA and recalls historical bigram pattern signatures (similarity >= 0.8) from prior human corrections.",
      "Next, the page is sliced into overlapping 1536px / 1024px tiles dispatched in parallel across Celery workers, followed by deterministic deduplication across tile seams.",
    ],
  },
  {
    id: "schema-validation",
    eyebrow: "04 · Strict Schema & text_id Grounding",
    title: "Anchoring coordinates to verified extraction via TILE_SCHEMA",
    paragraphs: [
      "Vision-LLMs routinely drift when asked to emit raw `[x, y, w, h]` coordinates for dense callouts. Instead, every tile prompt enforces a strict TILE_SCHEMA that permits `text_id`-only grounding references.",
      "Because the model must point back to pre-extracted OCR or CAD `text_id` tokens, every accepted balloon stays anchored to exact coordinates already verified on the sheet. Unrecognized IDs or malformed schema payloads are rejected before reaching reviewers.",
    ],
  },
  {
    id: "cross-model",
    eyebrow: "05 · Secondary-Model Verification",
    title: "Independent Claude ↔ Gemini re-read below 0.7 confidence",
    paragraphs: [
      "Any extracted dimension or GD&T item scoring below a `0.7` confidence threshold is routed to a secondary-model verification step. The alternate provider (Claude ↔ Gemini) inspects the cropped region independently — intentionally without recalled lesson hints — so the second opinion cannot echo a biased prompt cue.",
    ],
  },
  {
    id: "deterministic-checks",
    eyebrow: "06 · Deterministic Checks & Revision Diffs",
    title: "Nominal/tolerance sanity checks, DXF cross-checks, and revision comparison",
    paragraphs: [
      "Post-extraction rules verify nominal values, bilateral/unilateral tolerances, and unit formatting deterministically. When a DXF source is available, extracted balloons are cross-checked directly against native CAD `DIMENSION` entities.",
      "For drawing revisions, a spatial and semantic diff engine matches corresponding dimensions within `0.15` of the sheet diagonal so quality engineers immediately see added, removed, and modified callouts.",
    ],
  },
  {
    id: "human-gate-and-spend",
    eyebrow: "07 · Human Approval, Audit Trail & Spend Controls",
    title: "Mandatory reviewer sign-off, Fernet keys, RBAC, and HTTP 402 caps",
    paragraphs: [
      "No drawing leaves the system as approved on model output alone. Quality engineers review, split, merge, or correct balloons in the interactive workspace. Human corrections feed back into pattern-signature lesson mining while every state transition is recorded in an append-only `audit_events` log for traceability.",
    ],
    bullets: [
      "Security & access: provider API keys are Fernet-encrypted at rest and endpoints enforce role-based access control (RBAC).",
      "AI spend gate: monthly USD spend limits are checked before worker dispatch, failing closed with HTTP 402 when a workspace reaches its cap.",
    ],
  },
  {
    id: "exports-and-cmm",
    eyebrow: "08 · Exports & CMM Integration",
    title: "Ballooned drawings, AS9102 / PPAP Excel sheets, and ISO 2768-1 verdicts",
    paragraphs: [
      "Approved jobs generate clean ballooned PDF and PNG drawing overlays alongside structured inspection workbooks formatted for AS9102, PPAP, and customer-specific Excel templates.",
      "Coordinate Measuring Machine (CMM) `.xlsx` inspection results can be imported back against the ballooned dimension list, automatically computing ISO 2768-1 `OK / Not OK` conformance verdicts per characteristic.",
    ],
  },
];
