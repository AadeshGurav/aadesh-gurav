/** Every drawing on the work stage, by project id. What a drawing is made of is in formations/primitives.ts. */
import { alphaForge, ragAssistant } from "./formations/ai-systems.ts";
import { gposr, senderrr, tiffin } from "./formations/client-work.ts";
import { fastapi, nebuladb } from "./formations/open-source.ts";
import { Builder, type Drawing, type Formation } from "./formations/primitives.ts";

export const drawings: Record<string, Drawing> = {
  "rag-document-assistant": ragAssistant,
  alphaforge: alphaForge,
  "panchayat-tax": gposr,
  senderrr,
  tiffin,
  "fast-api-boilerplate": fastapi,
  nebuladb,
};

export function buildFormation(id: string): Formation {
  const b = new Builder(7);
  drawings[id].draw(b);
  return b.build();
}
