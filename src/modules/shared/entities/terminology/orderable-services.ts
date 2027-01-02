import { z } from "zod";
import config from "@/modules/shared/config/orderable-services.json";
import type { TerminologyConcept } from "./index";

/**
 * The clinic's own list of orderable services (`ServiceRequest.code`): LOINC codes in value sets that live on the
 * FHIR server (fhir-server `data/Kumaran`), grouped here for the screens. The config file holds the value sets'
 * canonical URLs (stable on every server; the numeric id is not, so it is looked up at run time; tests and scans are
 * two value sets and the combined list is read from both) and, for every
 * code, the everyday name the doctor and the laboratory use, some search words (LFT, USG...), its group and its kind
 * (pathology or imaging). When the clinic changes its list, change the value set files AND this config together.
 */
export type OrderableKind = "pathology" | "imaging";

const CodingSchema = z.object({ system: z.string(), code: z.string(), display: z.string() });
const ValueSetRefSchema = z.object({ id: z.string(), url: z.url() });
const EntrySchema = z.object({ code: z.string(), name: z.string(), aliases: z.array(z.string()) });

const ConfigSchema = z.object({
  valueSets: z.object({ pathology: ValueSetRefSchema, imaging: ValueSetRefSchema }),
  kinds: z.object({ pathology: z.object({ category: CodingSchema }), imaging: z.object({ category: CodingSchema }) }),
  groups: z.array(z.object({ id: z.string(), kind: z.enum(["pathology", "imaging"]), codes: z.array(EntrySchema) })),
});

/** Parsed once at start-up, so a typo in the JSON fails loudly instead of showing an empty list. */
export const ORDERABLE_CONFIG = ConfigSchema.parse(config);

export type OrderableGroup = (typeof ORDERABLE_CONFIG.groups)[number];

/**
 * One orderable test or scan. `display` is the everyday name (what the note and the laboratory show); `officialName`
 * is LOINC's own name. `kind` and `group` are absent for a code in the value set that the config does not list yet.
 */
export interface OrderableConcept extends TerminologyConcept {
  officialName: string;
  kind?: OrderableKind;
  /** Group id (a translation key under the dialog's `groups`), such as "liver". */
  group?: string;
}

export interface OrderablePlace {
  kind: OrderableKind;
  group: string;
  name: string;
  aliases: string[];
}

const placeByCode = new Map<string, OrderablePlace>(
  ORDERABLE_CONFIG.groups.flatMap((g) =>
    g.codes.map((e) => [e.code, { kind: g.kind, group: g.id, name: e.name, aliases: e.aliases }] as const),
  ),
);

export const orderablePlace = (code: string): OrderablePlace | undefined => placeByCode.get(code);

export const orderableGroups = (kind?: OrderableKind): OrderableGroup[] =>
  ORDERABLE_CONFIG.groups.filter((g) => !kind || g.kind === kind);

/** The `ServiceRequest.category` coding for a kind of order (Laboratory procedure or Imaging). */
export const orderableCategory = (kind: OrderableKind) => ORDERABLE_CONFIG.kinds[kind].category;

export interface OrderablePage {
  concepts: OrderableConcept[];
  total: number;
}

/** True when what the doctor typed matches the name, a search word, LOINC's name or the code (every word must). */
export function matchesOrderable(concept: OrderableConcept, text: string): boolean {
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  const place = orderablePlace(concept.code);
  const haystack = [concept.display, concept.officialName, concept.code, ...(place?.aliases ?? [])].join(" ").toLowerCase();
  return words.every((w) => haystack.includes(w));
}
