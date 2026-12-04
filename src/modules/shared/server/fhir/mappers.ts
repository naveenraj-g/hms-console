import {
  compact,
  splitLines,
  splitWords,
  type Address,
  type CodeableConcept,
  type Coding,
  type ContactPoint,
  type HumanName,
  type Identifier,
  type Period,
  type Reference,
} from "@/modules/shared/entities/fhir";
import type {
  AddressNode,
  CodeableConceptNode,
  CodingNode,
  ContactPointNode,
  HumanNameNode,
  IdentifierNode,
  PeriodNode,
  ReferenceNode,
} from "./nodes";

/**
 * FHIR datatype <-> form model, for every resource. `*FromFhir` reads what the gateway returned (missing
 * values become empty strings, lists become the text the form holds); `*ToFhir` builds the FHIR value to
 * send, with empty parts left out (`compact`), because a FHIR server refuses empty strings. A `*ToFhir`
 * returns `undefined` when nothing is filled in, so the caller can drop the element.
 */

// -- reading ----------------------------------------------------------------------------------------

export const periodFromFhir = (node?: PeriodNode | null): Period => ({ start: node?.start ?? "", end: node?.end ?? "" });

export const codingFromFhir = (node: CodingNode): Coding => ({
  system: node.system ?? "",
  code: node.code ?? "",
  display: node.display ?? "",
});

export const codeableConceptFromFhir = (node?: CodeableConceptNode | null): CodeableConcept => ({
  coding: (node?.coding ?? []).map(codingFromFhir),
  text: node?.text ?? "",
});

export const identifierFromFhir = (node: IdentifierNode): Identifier => ({
  use: node.use ?? "",
  type: codeableConceptFromFhir(node.type),
  system: node.system ?? "",
  value: node.value ?? "",
  period: periodFromFhir(node.period),
});

export const contactPointFromFhir = (node: ContactPointNode): ContactPoint => ({
  system: node.system ?? "",
  value: node.value ?? "",
  use: node.use ?? "",
  rank: node.rank == null ? "" : String(node.rank),
  period: periodFromFhir(node.period),
});

export const addressFromFhir = (node: AddressNode): Address => ({
  use: node.use ?? "",
  type: node.type ?? "",
  text: node.text ?? "",
  line: (node.line ?? []).join("\n"),
  city: node.city ?? "",
  district: node.district ?? "",
  state: node.state ?? "",
  postalCode: node.postalCode ?? "",
  country: node.country ?? "",
  period: periodFromFhir(node.period),
});

export const humanNameFromFhir = (node: HumanNameNode): HumanName => ({
  use: node.use ?? "",
  text: node.text ?? "",
  family: node.family ?? "",
  given: (node.given ?? []).join(" "),
  prefix: (node.prefix ?? []).join(" "),
  suffix: (node.suffix ?? []).join(" "),
  period: periodFromFhir(node.period),
});

export const referenceFromFhir = (node?: ReferenceNode | null): Reference => ({
  reference: node?.reference ?? "",
  display: node?.display ?? "",
});

// -- writing ----------------------------------------------------------------------------------------

export const periodToFhir = (period: Period) => compact({ start: period.start && dateTimeToFhir(period.start), end: period.end && dateTimeToFhir(period.end) });

export const codeableConceptToFhir = (concept: CodeableConcept) =>
  compact({
    coding: concept.coding.map((c) => ({ system: c.system, code: c.code, display: c.display })),
    text: concept.text,
  });

export const identifierToFhir = (identifier: Identifier) =>
  compact({
    use: identifier.use,
    type: codeableConceptToFhir(identifier.type),
    system: identifier.system,
    value: identifier.value,
    period: periodToFhir(identifier.period),
  });

export const contactPointToFhir = (point: ContactPoint) =>
  compact({
    system: point.system,
    value: point.value,
    use: point.use,
    rank: point.rank ? Number(point.rank) : undefined,
    period: periodToFhir(point.period),
  });

export const addressToFhir = (address: Address) =>
  compact({
    use: address.use,
    type: address.type,
    text: address.text,
    line: splitLines(address.line),
    city: address.city,
    district: address.district,
    state: address.state,
    postalCode: address.postalCode,
    country: address.country,
    period: periodToFhir(address.period),
  });

export const humanNameToFhir = (name: HumanName) =>
  compact({
    use: name.use,
    text: name.text,
    family: name.family,
    given: splitWords(name.given),
    prefix: splitWords(name.prefix),
    suffix: splitWords(name.suffix),
    period: periodToFhir(name.period),
  });

export const referenceToFhir = (reference: Reference) =>
  compact({ reference: reference.reference, display: reference.display });

/** Maps a list and drops the entries that turned out empty. */
export function listToFhir<T, R>(items: readonly T[], map: (item: T) => R | undefined): R[] {
  return items.map(map).filter((item): item is R => item !== undefined);
}

/** "08:00:00" -> "08:00" (what a time input holds). */
export const timeFromFhir = (time?: string | null) => (time ?? "").slice(0, 5);
/** "08:00" -> "08:00:00" (a FHIR time); empty stays empty. */
export const timeToFhir = (time: string) => (time ? `${time}:00` : "");

/**
 * A FHIR dateTime from what a form holds. A date alone is kept as it is; a time without seconds or time zone
 * ("2026-05-17T08:30", what a datetime-local input gives) is completed, because FHIR requires both once a time is given.
 */
export const dateTimeToFhir = (value: string) => {
  const text = value.trim().replace(" ", "T");
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(text)) return `${text}:00Z`;
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?$/.test(text)) return `${text}Z`;
  return text;
};
