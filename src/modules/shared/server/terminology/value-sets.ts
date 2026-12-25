import "server-only";
import { z } from "zod";
import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { ValueSetConcept } from "@/modules/shared/entities/terminology";
import { graphQLClient, type GraphQLOperation } from "@/modules/shared/server/graphql";

/**
 * Value sets read BY THEMSELVES, not through a resource field's binding. A field binding lives on the FHIR server
 * and other applications use it, so this app leaves the bindings alone and asks for its own value set directly.
 *
 * The set is named by its canonical URL, which is the same on every server, and the gateway expands it in ONE call
 * (`expandTerminologyValueSetByUrl`, the FHIR `ValueSet/$expand?url=` operation). Nothing here looks up or remembers
 * a database id any more: the same set has a different id on every database.
 */
const ExpandSchema = z.object({
  expandTerminologyValueSetByUrl: z.object({
    total: z.number(),
    concepts: z.array(
      z.object({
        code: z.string(),
        display: z.string(),
        system: z.string().nullish(),
        definition: z.string().nullish(),
        synonyms: z.array(z.string()).nullish(),
      }),
    ),
  }),
});

const expandOperation = (
  url: string,
  q: string,
  limit: number,
  offset: number,
): GraphQLOperation<z.infer<typeof ExpandSchema>> => ({
  name: "ExpandTerminologyValueSetByUrl",
  query: `query ExpandTerminologyValueSetByUrl($url: String!, $q: String, $limit: Int!, $offset: Int!) {
    expandTerminologyValueSetByUrl(url: $url, q: $q, limit: $limit, offset: $offset) {
      total
      concepts { code display system definition synonyms }
    }
  }`,
  variables: { url, q: q || undefined, limit, offset },
  schema: ExpandSchema,
});

export interface ValueSetQuery {
  /** Canonical URL of the value set. */
  url: string;
  q?: string;
  offset?: number;
  limit?: number;
}

export interface ValueSetPage {
  concepts: ValueSetConcept[];
  total: number;
}

/** One page of a value set's concepts, optionally filtered by `q` (searched by the terminology service). */
export async function expandValueSet(actor: Actor, query: ValueSetQuery): Promise<ValueSetPage> {
  const { url, q = "", offset = 0, limit = 30 } = query;
  const { expandTerminologyValueSetByUrl: r } = await graphQLClient.execute(
    expandOperation(url, q, limit, offset),
    actor,
  );
  return {
    total: r.total,
    concepts: r.concepts.map((c) => ({
      code: c.code,
      display: c.display,
      system: c.system ?? "",
      ...(c.definition && { definition: c.definition }),
      synonyms: c.synonyms ?? [],
    })),
  };
}

const WHOLE_PAGE = 100;
/** The most concepts read for one list, so a very large value set can never keep a request busy. */
const WHOLE_LIMIT = 2000;

/** Every concept of a SMALL value set (the clinic's own lists, tens to a few hundred), read page by page. */
export async function expandWholeValueSet(actor: Actor, url: string): Promise<ValueSetConcept[]> {
  const concepts: ValueSetConcept[] = [];
  for (let offset = 0; offset < WHOLE_LIMIT; offset += WHOLE_PAGE) {
    const page = await expandValueSet(actor, { url, offset, limit: WHOLE_PAGE });
    concepts.push(...page.concepts);
    if (offset + WHOLE_PAGE >= page.total || page.concepts.length === 0) break;
  }
  return concepts;
}
