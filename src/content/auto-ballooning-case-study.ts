export interface CaseStudyMetric {
  value: string;
  label: string;
  caveat: string;
}

export interface CaseStudySection {
  id: string;
  title: string;
  paragraphs: string[];
  bullets?: string[];
  code?: string;
}

export const caseMetrics: CaseStudyMetric[] = [
  {
    value: "0.96 precision",
    label: "0.88 recall · 0.92 F1",
    caveat: "Early test on 187 hand-marked balloons across 4 drawings. One drawing timed out in early runs.",
  },
  {
    value: "874 + 308 tests",
    label: "Python and Playwright",
    caveat: "Python tests mock the models. Browser tests use stubbed APIs.",
  },
  {
    value: "HTTP 402",
    label: "Monthly spend cap",
    caveat: "FastAPI stops the job before the next model call.",
  },
];

export const caseSections: CaseStudySection[] = [
  {
    id: "problem",
    title: "Mind the decimal point",
    paragraphs: [
      "Shrink a whole drawing to fit a prompt and tiny tolerances blur. I render it at 300 DPI, send overlapping tiles to Celery workers, then merge duplicates at the seams.",
    ],
  },
  {
    id: "schema-validation",
    title: "Show me where",
    paragraphs: [
      "Ask a model for pixel coordinates and it can invent a perfectly convincing box. So I give each piece of text an ID and record its position first.",
      "The model has to return a real `text_id`. Below 0.7 confidence, a second model reads the crop independently.",
    ],
  },
  {
    id: "human-gate-and-spend",
    title: "Who signs?",
    paragraphs: [
      "The software checks units and tolerances against the drawing. A quality engineer corrects the marks and signs off before the system exports the inspection sheet for AS9102 or PPAP.",
      "The models don’t get a signature box.",
    ],
  },
];
