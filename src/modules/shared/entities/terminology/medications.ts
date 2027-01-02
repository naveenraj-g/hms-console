import { z } from "zod";
import config from "@/modules/shared/config/medications.json";
import type { ValueSetConcept } from "./index";

/**
 * The clinic's own list of medicines (`MedicationRequest.medication`): the clinic's own product codes (its code system
 * `kumaran-medicines`; RxNorm and SNOMED CT codes are still read if a list carries them) in a value set that
 * lives on the FHIR server (fhir-server `data/Kumaran/client-data/medications`, made from the clinic's stock list `stock.csv`). The list itself (which
 * codes, what each is for) is read from that value set. The config file adds what the terminology service cannot say on
 * its own: for each code the clinic's name, the Indian brand names and the group it is shown under. A SNOMED CT concept
 * arrives with SNOMED's own synonyms, stored before ours, so the clinic's name cannot be told apart there.
 *
 * The file is MADE by fhir-server's `scripts/kumaran_client_medications/build.py` (`--console <this file>`): do not edit it by hand.
 * When the clinic changes its list, rebuild and copy it together with the value set files.
 */
const ConfigSchema = z.object({
  valueSet: z.object({ id: z.string(), url: z.url() }),
  groups: z.array(
    z.object({
      id: z.string(),
      codes: z.array(z.object({ system: z.enum(["kumaran", "rxnorm", "sct"]), code: z.string(), name: z.string(), brands: z.array(z.string()), generic: z.string().optional() })),
    }),
  ),
});

/** Parsed once at start-up, so a typo in the JSON fails loudly instead of showing an empty list. */
export const MEDICATIONS_CONFIG = ConfigSchema.parse(config);

const SYSTEM_URL = { kumaran: "https://hms.drgodly.com/fhir/CodeSystem/kumaran-medicines", rxnorm: "http://www.nlm.nih.gov/research/umls/rxnorm", sct: "http://snomed.info/sct" } as const;

const placeByKey = new Map<string, { group: string; order: number; name: string; brands: string[]; generic: string }>(
  MEDICATIONS_CONFIG.groups.flatMap((group, groupIndex) =>
    group.codes.map((entry, index) => [`${SYSTEM_URL[entry.system]}|${entry.code}`, { group: group.id, order: groupIndex * 1000 + index, name: entry.name, brands: entry.brands, generic: entry.generic ?? "" }] as const),
  ),
);

/**
 * One medicine on the clinic's list. `name` is what the prescription shows (ingredients, strength and form); the code
 * system's own wording is `officialName` and goes on the coding. `system` is the clinic's own code system (or RxNorm / SNOMED CT).
 */
export interface MedicationConcept {
  code: string;
  system: string;
  name: string;
  officialName: string;
  /** Indian brand names. */
  brands: string[];
  /** The generic name from the clinic's stock list (searchable; may be empty). */
  generic: string;
  /** What it is for, in one sentence. */
  definition?: string;
  /** Group id (a translation key under `medications.groups`); absent for a code the config does not list yet. */
  group?: string;
  /** Position in the config (group by group), for sorting; a code the config does not list yet goes last. */
  order: number;
}

export interface MedicationPage {
  concepts: MedicationConcept[];
  total: number;
}

/** A concept of the value set joined with the config: the clinic's name and brands. Unlisted codes show the code system's name. */
export function toMedicationConcept(concept: ValueSetConcept): MedicationConcept {
  const place = placeByKey.get(`${concept.system}|${concept.code}`);
  return {
    code: concept.code,
    system: concept.system,
    name: place?.name ?? concept.display,
    officialName: concept.display,
    brands: place?.brands ?? [],
    generic: place?.generic ?? "",
    ...(concept.definition && { definition: concept.definition }),
    ...(place && { group: place.group }),
    order: place?.order ?? Number.MAX_SAFE_INTEGER,
  };
}

const words = (text: string) => text.toLowerCase().split(/\s+/).filter(Boolean);

/**
 * True when every word typed is in the name, a brand, the official name or what the medicine is for. The code is
 * not searched as text (a short number would match half the list); typing the whole code still finds it.
 */
export function matchesMedication(medicine: MedicationConcept, text: string): boolean {
  const wanted = words(text);
  if (wanted.length === 0) return true;
  if (wanted.length === 1 && wanted[0] === medicine.code.toLowerCase()) return true;
  const haystack = [medicine.name, ...medicine.brands, medicine.generic, medicine.officialName, medicine.definition ?? ""].join(" ").toLowerCase();
  return wanted.every((word) => haystack.includes(word));
}

/**
 * How well the typed text fits, best first: 0 a brand or the name IS the text ("pantocid" finds Pantocid), 1 one starts
 * with it, 2 a word of one starts with it, 3 it is inside one, 4 only the official name or what it is for matched.
 */
export function medicationRank(medicine: MedicationConcept, text: string): number {
  const typed = text.trim().toLowerCase();
  if (!typed) return 0;
  const names = [medicine.name, ...medicine.brands].map((n) => n.toLowerCase());
  if (names.some((n) => n === typed)) return 0;
  if (names.some((n) => n.startsWith(typed))) return 1;
  const first = words(text)[0] ?? typed;
  if (names.some((n) => n.split(/[\s(]+/).some((part) => part.startsWith(first)))) return 2;
  return names.some((n) => n.includes(first)) ? 3 : 4;
}

/** The order to list them in: with no text, the config's order (group by group); with text, the best match first. */
export function sortMedications(list: MedicationConcept[], text: string): MedicationConcept[] {
  return [...list].sort((a, b) =>
    text.trim()
      ? medicationRank(a, text) - medicationRank(b, text) || a.name.localeCompare(b.name)
      : a.order - b.order || a.name.localeCompare(b.name),
  );
}
