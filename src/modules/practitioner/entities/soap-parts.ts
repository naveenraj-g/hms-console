import type { Soap } from "./note";

/**
 * The parts of a SOAP note the AI can suggest, one by one. The doctor picks the parts to use; a part is only ever
 * added to the doctor's text, never swapped for it.
 */
export type SoapPartId = "summary" | "chiefComplaint" | "history" | "symptoms" | "findings" | "possibleConditions" | "reasoning" | "nextSteps" | "whenToSeekCare";

interface Part {
  id: SoapPartId;
  /** The part's text, or its lines for a list. */
  read: (soap: Soap) => string | string[];
  write: (soap: Soap, value: string | string[]) => Soap;
}

const text = (id: SoapPartId, read: (soap: Soap) => string, write: (soap: Soap, value: string) => Soap): Part => ({
  id,
  read,
  write: (soap, value) => write(soap, value as string),
});
const lines = (id: SoapPartId, read: (soap: Soap) => string[], write: (soap: Soap, value: string[]) => Soap): Part => ({
  id,
  read,
  write: (soap, value) => write(soap, value as string[]),
});

export const SOAP_PARTS: readonly Part[] = [
  text("summary", (s) => s.summary, (s, v) => ({ ...s, summary: v })),
  text("chiefComplaint", (s) => s.subjective.chiefComplaint, (s, v) => ({ ...s, subjective: { ...s.subjective, chiefComplaint: v } })),
  text("history", (s) => s.subjective.history, (s, v) => ({ ...s, subjective: { ...s.subjective, history: v } })),
  lines("symptoms", (s) => s.subjective.symptoms, (s, v) => ({ ...s, subjective: { ...s.subjective, symptoms: v } })),
  lines("findings", (s) => s.findings, (s, v) => ({ ...s, findings: v })),
  lines("possibleConditions", (s) => s.assessment.possibleConditions, (s, v) => ({ ...s, assessment: { ...s.assessment, possibleConditions: v } })),
  text("reasoning", (s) => s.assessment.reasoning, (s, v) => ({ ...s, assessment: { ...s.assessment, reasoning: v } })),
  lines("nextSteps", (s) => s.plan.nextSteps, (s, v) => ({ ...s, plan: { ...s.plan, nextSteps: v } })),
  text("whenToSeekCare", (s) => s.plan.whenToSeekCare, (s, v) => ({ ...s, plan: { ...s.plan, whenToSeekCare: v } })),
];

const partOf = (id: SoapPartId): Part => SOAP_PARTS.find((part) => part.id === id)!;

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** The parts the AI wrote something for. */
export const suggestedParts = (ai: Soap): SoapPartId[] =>
  SOAP_PARTS.filter((part) => {
    const value = part.read(ai);
    return Array.isArray(value) ? value.length > 0 : value.trim() !== "";
  }).map((part) => part.id);

/** True when the doctor's note already holds everything the AI suggested for this part. */
export function partIsUsed(soap: Soap, ai: Soap, id: SoapPartId): boolean {
  const part = partOf(id);
  const mine = part.read(soap);
  const theirs = part.read(ai);
  if (Array.isArray(theirs)) return theirs.every((line) => (mine as string[]).some((existing) => same(existing, line)));
  return (mine as string).toLowerCase().includes(theirs.trim().toLowerCase());
}

/** Adds the AI's part to the doctor's note: written when the part is empty, otherwise added after what is there. */
export function applyPart(soap: Soap, ai: Soap, id: SoapPartId): Soap {
  if (partIsUsed(soap, ai, id)) return soap;
  const part = partOf(id);
  const mine = part.read(soap);
  const theirs = part.read(ai);
  if (Array.isArray(theirs)) {
    const missing = theirs.filter((line) => !(mine as string[]).some((existing) => same(existing, line)));
    return part.write(soap, [...(mine as string[]), ...missing]);
  }
  const base = (mine as string).trim();
  return part.write(soap, base ? `${base}\n\n${theirs.trim()}` : theirs.trim());
}

export function applyAllParts(soap: Soap, ai: Soap): Soap {
  return SOAP_PARTS.reduce((current, part) => applyPart(current, ai, part.id), soap);
}
