import "server-only";
import { z } from "zod";
import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { TerminologyConcept } from "@/modules/shared/entities/terminology";
import { AppError, NotFoundError } from "@/modules/shared/server/errors";
import { graphQLClient, type GraphQLOperation } from "@/modules/shared/server/graphql";

/**
 * Value sets read BY THEMSELVES, not through a resource field's binding. A field binding lives on the FHIR server
 * and other applications use it, so this app leaves the bindings alone and asks for its own value set directly.
 *
 * The gateway expands a set by its numeric id, and that id belongs to one database (the same set has another id on
 * the hosted server). So the caller names the set by its canonical URL, which is the same everywhere, and the id is
 * looked up once and kept for the life of the server process.
 */
const idByUrl = new Map<string, number>();

const FindSchema = z.object({
  terminologyValueSets: z.object({
    valueSets: z.array(z.object({ id: z.number(), canonicalUrl: z.string() })),
  }),
});

const findOperation = (url: string): GraphQLOperation<z.infer<typeof FindSchema>> => ({
  name: "TerminologyValueSets",
  query: `query TerminologyValueSets($q: String!, $limit: Int!) {
    terminologyValueSets(q: $q, limit: $limit) { valueSets { id canonicalUrl } }
  }`,
  // The gateway searches name, title and URL for a keyword: the last part of the URL is the value set's id.
  variables: { q: url.slice(url.lastIndexOf("/") + 1), limit: 20 },
  schema: FindSchema,
});

async function resolveValueSetId(actor: Actor, url: string): Promise<number> {
  const known = idByUrl.get(url);
  if (known !== undefined) return known;

  const { terminologyValueSets } = await graphQLClient.execute(findOperation(url), actor);
  const match = terminologyValueSets.valueSets.find((v) => v.canonicalUrl === url);
  if (!match) throw new NotFoundError(`Value set ${url} is not loaded on the terminology server`);
  idByUrl.set(url, match.id);
  return match.id;
}

const ExpandSchema = z.object({
  expandTerminologyValueSet: z.object({
    total: z.number(),
    concepts: z.array(z.object({ code: z.string(), display: z.string(), system: z.string().nullish() })),
  }),
});

const expandOperation = (
  id: number,
  q: string,
  limit: number,
  offset: number,
): GraphQLOperation<z.infer<typeof ExpandSchema>> => ({
  name: "ExpandTerminologyValueSet",
  query: `query ExpandTerminologyValueSet($id: Int!, $q: String, $limit: Int!, $offset: Int!) {
    expandTerminologyValueSet(valueSetId: $id, q: $q, limit: $limit, offset: $offset) {
      total
      concepts { code display system }
    }
  }`,
  variables: { id, q: q || undefined, limit, offset },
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
  concepts: TerminologyConcept[];
  total: number;
}

/** One page of a value set's concepts, optionally filtered by `q` (searched by the terminology service). */
export async function expandValueSet(actor: Actor, query: ValueSetQuery): Promise<ValueSetPage> {
  const { url, q = "", offset = 0, limit = 30 } = query;

  const run = async () => {
    const id = await resolveValueSetId(actor, url);
    const { expandTerminologyValueSet: r } = await graphQLClient.execute(expandOperation(id, q, limit, offset), actor);
    return {
      total: r.total,
      concepts: r.concepts.map((c) => ({ code: c.code, display: c.display, system: c.system ?? "" })),
    };
  };

  try {
    return await run();
  } catch (error) {
    // The remembered id can go stale when the terminology database is reloaded: look it up again, once.
    if (error instanceof AppError && error.code === "NOT_FOUND" && idByUrl.delete(url)) return run();
    throw error;
  }
}
