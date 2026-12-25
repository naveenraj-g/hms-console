import "server-only";
import type { Actor } from "@/modules/shared/entities/auth/actor";
import {
  ORDERABLE_CONFIG,
  matchesOrderable,
  orderablePlace,
  type OrderableConcept,
  type OrderableKind,
  type OrderablePage,
} from "@/modules/shared/entities/terminology/orderable-services";
import { expandWholeValueSet } from "./value-sets";

export interface OrderableQuery {
  /** Only pathology or only imaging; leave out for both. */
  kind?: OrderableKind;
  q?: string;
  offset?: number;
  limit?: number;
}

/** The value sets are small (tens of tests), so they are read whole; the terminology service's own text search only knows LOINC's names. */
const ORDER = new Map(ORDERABLE_CONFIG.groups.flatMap((g) => g.codes).map((e, i) => [e.code, i] as const));

async function readWholeSet(actor: Actor, url: string): Promise<OrderableConcept[]> {
  const concepts: OrderableConcept[] = [];
  for (const { code, display, system } of await expandWholeValueSet(actor, url)) {
    const place = orderablePlace(code);
    concepts.push({
      code,
      system,
      officialName: display,
      display: place?.name ?? display,
      ...(place && { kind: place.kind, group: place.group }),
    });
  }
  return concepts;
}

/**
 * The clinic's orderable tests and scans (`ServiceRequest.code`): the combined value set, or the pathology or
 * imaging set alone, in the order of the config file's groups. Search matches the everyday name, the search words
 * from the config (LFT, USG...), LOINC's name and the code.
 */
export async function searchOrderableServices(actor: Actor, query: OrderableQuery = {}): Promise<OrderablePage> {
  const { kind, q = "", offset = 0, limit = 30 } = query;
  const all = await readWholeSet(actor, ORDERABLE_CONFIG.valueSets[kind ?? "orderable"].url);

  const matching = all
    .filter((c) => matchesOrderable(c, q))
    // The config's order (group by group); a code the config does not list yet goes last.
    .sort((a, b) => (ORDER.get(a.code) ?? 1e9) - (ORDER.get(b.code) ?? 1e9));

  return { total: matching.length, concepts: matching.slice(offset, offset + limit) };
}
