/**
 * One hands-on run for each system on the stage (Senderrr has its own composer).
 * A run lights the drawing in the system's working order up to a stop, while
 * the steps below it tick off, so the reader sees the design do its job.
 *
 * Each `at` and `to` is a point on the formation's `order` scale (0..1); the
 * test checks every stop really separates what is lit from what is not.
 */
import type { FormationId } from "./formations";

export interface DemoStep {
  at: number;
  text: string;
}

export interface DemoPhase {
  button: string;
  /** How far along the order this phase lights the system. */
  to: number;
  start: string;
  done: string;
  /** Lights from zero again instead of carrying on. */
  restart?: boolean;
  /** Where it stops instead, and what it says, when the demo's option is ticked. */
  failed?: { to: number; done: string };
  /** Seconds the next phase stays open; past it, the run is refused and starts over. */
  window?: number;
}

export interface Demo {
  intro: string;
  option?: string;
  steps: DemoStep[];
  phases: DemoPhase[];
  expired?: string;
}

export const DEMOS: Partial<Record<FormationId, Demo>> = {
  fastapi: {
    intro: "Send one request through the middleware, then retry it.",
    steps: [
      { at: 0, text: "Body limit" },
      { at: 0.08, text: "CSRF" },
      { at: 0.17, text: "Timeout" },
      { at: 0.25, text: "Rate limit" },
      { at: 0.34, text: "Idempotency" },
      { at: 0.42, text: "RBAC" },
      { at: 0.7, text: "Data service" },
      { at: 0.86, text: "Store" },
    ],
    phases: [
      {
        button: "Send a request",
        to: 1,
        restart: true,
        start: "Request sent with an Idempotency-Key.",
        done: "200 OK through every layer. The response is stored against its key. Now retry it.",
      },
      {
        button: "Retry the same request",
        to: 0.36,
        restart: true,
        start: "Retrying with the same key.",
        done: "Same key, so the stored response comes back at the idempotency layer. Nothing behind it runs twice.",
      },
    ],
  },
  panchayat: {
    intro: "Pay a village’s tax by UPI, then approve it as the village admin.",
    steps: [
      { at: 0.3, text: "Screenshot uploaded" },
      { at: 0.9, text: "OCR reads it" },
      { at: 1, text: "A person approves" },
    ],
    phases: [
      {
        button: "Upload a payment proof",
        to: 0.96,
        restart: true,
        start: "Payment screenshot uploaded.",
        done: "OCR has read it. It now waits for a person: nothing is marked paid on OCR alone.",
      },
      {
        button: "Approve as the village admin",
        to: 1,
        start: "Approving.",
        done: "Approved, and marked paid in that village’s sheet.",
      },
    ],
  },
  alphaforge: {
    intro: "Run a day’s scan. The plan it finds lapses unless approved in 120 seconds.",
    steps: [
      { at: 0.1, text: "Market data" },
      { at: 0.3, text: "Scanners" },
      { at: 0.55, text: "Risk gate" },
      { at: 0.8, text: "Model review" },
      { at: 1, text: "Human approval" },
    ],
    phases: [
      {
        button: "Run today’s scan",
        to: 0.85,
        restart: true,
        start: "Scanning the day’s market data.",
        done: "One plan reached review. Approve its hash within 120 seconds or it lapses.",
        window: 120,
      },
      {
        button: "Approve the plan hash",
        to: 1,
        start: "Checking the plan hash.",
        done: "Approved in time. The order goes to paper trading.",
      },
    ],
    expired: "120 seconds passed, so the plan lapsed. Nothing was sent: the system fails closed.",
  },
  polystore: {
    intro: "Write one record to all three stores through the adapter.",
    option: "Make the Neo4j write fail",
    steps: [
      { at: 0.02, text: "Adapter" },
      { at: 0.3, text: "MariaDB row" },
      { at: 0.6, text: "MongoDB document" },
      { at: 0.9, text: "Neo4j edges" },
    ],
    phases: [
      {
        button: "Write one record",
        to: 1,
        restart: true,
        start: "Writing through the adapter.",
        done: "One record, three shapes: a row, a document and its edges.",
        failed: {
          to: 0.62,
          done: "Neo4j refused the write. A named error is raised, and the orphan sweep will report the record.",
        },
      },
    ],
  },
  tiffin: {
    intro: "Scan coupons with the network off, then bring it back.",
    steps: [
      { at: 0.5, text: "Scan offline" },
      { at: 0.95, text: "Sync" },
      { at: 1, text: "Rules check" },
    ],
    phases: [
      {
        button: "Scan coupons offline",
        to: 0.5,
        restart: true,
        start: "Network off. Scanning.",
        done: "Every phone kept scanning. The scans wait in a queue on each phone.",
      },
      {
        button: "Bring the network back",
        to: 1,
        start: "Network back. Syncing.",
        done: "Synced to Firestore. Its security rules checked every write.",
      },
    ],
  },
};

/** How many steps a run has reached at progress p. */
export function stepsReached(demo: Demo, p: number): number {
  return demo.steps.filter((s) => p >= s.at).length;
}
