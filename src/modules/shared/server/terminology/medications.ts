import "server-only";
import type { Actor } from "@/modules/shared/entities/auth/actor";
import {
  MEDICATIONS_CONFIG,
  matchesMedication,
  sortMedications,
  toMedicationConcept,
  type MedicationPage,
} from "@/modules/shared/entities/terminology/medications";
import { expandWholeValueSet } from "./value-sets";

export interface MedicationQuery {
  q?: string;
  offset?: number;
  limit?: number;
}

/**
 * The clinic's medicines for the doctor's picker. The list is small (a few hundred at most), so it is read whole and
 * filtered here: the terminology service's own text search does not know the clinic's brand names the same way. A
 * match on the name or a brand comes before one that only matched the official name or what the medicine is for.
 */
export async function searchMedications(actor: Actor, query: MedicationQuery = {}): Promise<MedicationPage> {
  const { q = "", offset = 0, limit = 30 } = query;
  const all = (await expandWholeValueSet(actor, MEDICATIONS_CONFIG.valueSet.url)).map(toMedicationConcept);
  const matching = sortMedications(all.filter((medicine) => matchesMedication(medicine, q)), q);
  return { total: matching.length, concepts: matching.slice(offset, offset + limit) };
}
