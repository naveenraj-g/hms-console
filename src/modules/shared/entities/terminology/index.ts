import { z } from "zod";

/**
 * Terminology: the codes a FHIR element may hold (for example `Organization.type` or `Address.use`).
 * The FHIR server stores the value sets; the gateway serves them by resource and field.
 */
export interface TerminologyConcept {
  code: string;
  display: string;
  /** Canonical URL of the code system the code belongs to. Empty for plain FHIR `code` elements. */
  system: string;
}

/** A concept of a value set as the terminology service stores it: its description and its synonyms come with it. */
export interface ValueSetConcept extends TerminologyConcept {
  /** One sentence on what it is (set by the clinic's list), when there is one. */
  definition?: string;
  /** Other names, in the order the list gave them. For the clinic's medicines the first is the clinic's own name. */
  synonyms: string[];
}

export interface TerminologyPage {
  concepts: TerminologyConcept[];
  total: number;
  /** "required" | "extensible" | "preferred" | "example", when the field is bound to a value set. */
  bindingStrength?: string;
  /** Title of the bound value set, for the picker's footer or hint. */
  valueSet?: string;
}

/** What the browser may ask: a resource field, an optional search text and a page. Validated on the server. */
export const TerminologyQuerySchema = z.object({
  resource: z.string().regex(/^[A-Z][A-Za-z]{1,40}$/),
  field: z.string().regex(/^[A-Za-z][A-Za-z0-9.]{0,80}$/),
  q: z.string().trim().max(80).default(""),
  offset: z.coerce.number().int().min(0).max(100_000).default(0),
  limit: z.coerce.number().int().min(1).max(100).default(30),
});
export type TerminologyQuery = z.infer<typeof TerminologyQuerySchema>;
