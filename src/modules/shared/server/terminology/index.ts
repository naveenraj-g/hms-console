import "server-only";
import { z } from "zod";

export { expandValueSet, type ValueSetPage, type ValueSetQuery } from "./value-sets";
export { searchOrderableServices, type OrderableQuery } from "./orderable-services";
export { searchMedications, type MedicationQuery } from "./medications";
import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { TerminologyPage, TerminologyQuery } from "@/modules/shared/entities/terminology";
import { graphQLClient, type GraphQLOperation } from "@/modules/shared/server/graphql";

const DataSchema = z.object({
  terminologyConceptsForField: z.object({
    valueSet: z.object({ title: z.string().nullish(), name: z.string().nullish() }).nullish(),
    bindingStrength: z.string().nullish(),
    total: z.number(),
    concepts: z.array(z.object({ code: z.string(), display: z.string(), system: z.string().nullish() })),
  }),
});

const operation = (query: TerminologyQuery): GraphQLOperation<z.infer<typeof DataSchema>> => ({
  name: "TerminologyConceptsForField",
  query: `query TerminologyConceptsForField($resource: String!, $field: String!, $q: String, $limit: Int!, $offset: Int!) {
    terminologyConceptsForField(resource: $resource, field: $field, q: $q, limit: $limit, offset: $offset) {
      valueSet { title name }
      bindingStrength
      total
      concepts { code display system }
    }
  }`,
  variables: { ...query, q: query.q || undefined },
  schema: DataSchema,
});

/** One page of the codes allowed for `resource.field`, optionally filtered by `q` (searched by the terminology service). */
export async function searchFieldConcepts(actor: Actor, query: TerminologyQuery): Promise<TerminologyPage> {
  const { terminologyConceptsForField: r } = await graphQLClient.execute(operation(query), actor);
  return {
    total: r.total,
    concepts: r.concepts.map((c) => ({ code: c.code, display: c.display, system: c.system ?? "" })),
    ...(r.bindingStrength && { bindingStrength: r.bindingStrength }),
    ...((r.valueSet?.title ?? r.valueSet?.name) && { valueSet: (r.valueSet?.title ?? r.valueSet?.name) as string }),
  };
}
