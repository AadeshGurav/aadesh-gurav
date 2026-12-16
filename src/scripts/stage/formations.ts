/**
 * Point formations for the work stage. Each one draws a project's real
 * system as a cloud of POINTS points, so the scene can morph between them.
 *
 * Every formation returns three parallel arrays:
 *   position  x,y,z per point
 *   order     0..1 per point: the sequence the system works in (a scan, a
 *             send, a write). The shader runs its activity wave along it.
 *   role      0 = structure, 1 = a unit of work, 2 = the core (the phone,
 *             the data service, the human approval)
 *
 * Pure functions with a seeded random, so every build draws the same picture.
 */

import { aiSystemLabels, autoballooning, rag } from "./formations/ai-systems.ts";
import { clockapp, distributedSystemLabels, plmlite } from "./formations/distributed-systems.ts";
import {
  alphaforge, existingLabels, fastapi, groupCentres, panchayat, polystore, senderrr, tiffin,
} from "./formations/existing.ts";
import { GROUPS, POINTS, fibonacciSphere, type Formation, type PartLabel } from "./formations/primitives.ts";

export { GROUPS, POINTS, fibonacciSphere, groupCentres, type Formation, type PartLabel };

export type FormationId =
  | "autoballooning"
  | "rag"
  | "alphaforge"
  | "fastapi"
  | "plmlite"
  | "clockapp"
  | "panchayat"
  | "senderrr"
  | "tiffin"
  | "polystore";

const builders: Record<FormationId, () => Formation> = {
  autoballooning,
  rag,
  alphaforge,
  fastapi,
  plmlite,
  clockapp,
  panchayat,
  senderrr,
  tiffin,
  polystore,
};

/** Names for the parts of each drawing, pinned to where they sit, so the stage can label itself. */
export function partLabels(id: FormationId): PartLabel[] {
  if (id === "autoballooning" || id === "rag") return aiSystemLabels(id);
  if (id === "plmlite" || id === "clockapp") return distributedSystemLabels(id);
  return existingLabels(id);
}

export const FORMATION_IDS = Object.keys(builders) as FormationId[];

export function buildFormation(id: FormationId): Formation {
  return builders[id]();
}
