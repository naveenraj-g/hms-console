import { z } from "zod";
import type { Actor } from "@/modules/shared/entities/auth/actor";
import { DEPENDENCY_SAMPLE, type DependencyGroup, type DependencyItem, type DependencyMode } from "@/modules/shared/entities/hierarchy";
import { AppError, DependenciesError } from "@/modules/shared/server/errors";
import type { GraphQLClient } from "@/modules/shared/server/graphql";
import type { DependencyCheckable } from "./hierarchy";

/** The gateway refused because the user may not read that resource (the client reports it as an `AppError` with the FORBIDDEN code). */
const isForbidden = (error: unknown) => error instanceof AppError && error.code === "FORBIDDEN";

/** Refuses to go on while anything still depends on the record (HAS_DEPENDENCIES); the screens show the list from the same check. */
export async function assertNoDependencies(service: DependencyCheckable, actor: Actor, id: string, mode: DependencyMode): Promise<void> {
  if ((await service.dependencies(actor, id, mode)).groups.length > 0) throw new DependenciesError();
}

/** What a dependency search returns for each record: only what is needed to name it. */
const NodeSchema = z.object({
  id: z.string(),
  name: z.string().nullish(),
  url: z.string().nullish(),
  comment: z.string().nullish(),
  practitioner: z.object({ display: z.string().nullish() }).nullish(),
});
type DependencyNode = z.infer<typeof NodeSchema>;

/** One thing to look for: records of another resource that point at the one being changed. */
export interface DependencyProbe {
  /** What kind of record this is (the group's name in the report). */
  kind: string;
  /** GraphQL search field of the other resource, e.g. `searchFhirHealthcareServices`. */
  searchField: string;
  /** Where its records are in the answer, e.g. `healthcareServices`. */
  listField: string;
  /** FHIR search parameters that find the records pointing at this one (and, when only the active ones matter, that they are active). */
  params: { name: string; value: string }[];
  /** The GraphQL selection that names a record, e.g. `id name`. */
  selection: string;
  /** How a record is shown and where it can be opened. */
  toItem: (node: DependencyNode) => DependencyItem;
}

const ResultSchema = z.object({ total: z.number().nullish() });

/** One request for the given probes: an aliased search each. The count is the total, and only the first few records are named. */
function operation(probes: readonly DependencyProbe[]) {
  const variables: Record<string, unknown> = { count: DEPENDENCY_SAMPLE };
  probes.forEach((probe, index) => (variables[`p${index}`] = probe.params));
  const declarations = probes.map((_, index) => `$p${index}: [FhirSearchParamInput!]`).join(", ");
  const fields = probes.map((probe, index) => `d${index}: ${probe.searchField}(params: $p${index}, count: $count, total: ACCURATE) { total ${probe.listField} { ${probe.selection} } }`).join("\n  ");
  return {
    name: "Dependencies",
    query: `query Dependencies($count: Int!, ${declarations}) {\n  ${fields}\n}`,
    variables,
    schema: z.object(Object.fromEntries(probes.map((probe, index) => [`d${index}`, ResultSchema.extend({ [probe.listField]: z.array(NodeSchema) })]))),
  };
}

function toGroups(probes: readonly DependencyProbe[], data: Record<string, Record<string, unknown>>): DependencyGroup[] {
  return probes.flatMap((probe, index) => {
    const result = data[`d${index}`];
    const nodes = (result?.[probe.listField] as DependencyNode[] | undefined) ?? [];
    const total = (result?.total as number | null | undefined) ?? nodes.length;
    return total > 0 ? [{ kind: probe.kind, total, items: nodes.map(probe.toItem) }] : [];
  });
}

/**
 * Looks for records that depend on one, in ONE gateway request (an aliased search per kind). The gateway only
 * answers for the resources the user may read, and refuses the whole request when one is forbidden, so when that
 * happens each kind is asked on its own and the ones the user cannot read are left out: the check then covers what
 * this user can see, instead of failing as a whole. Any other failure is passed on.
 */
export async function findDependencies(gateway: GraphQLClient, actor: Actor, probes: readonly DependencyProbe[]): Promise<DependencyGroup[]> {
  if (probes.length === 0) return [];
  try {
    return toGroups(probes, (await gateway.execute(operation(probes), actor)) as Record<string, Record<string, unknown>>);
  } catch (error) {
    if (!isForbidden(error)) throw error;
  }
  const separate = await Promise.all(
    probes.map(async (probe) => {
      try {
        return toGroups([probe], (await gateway.execute(operation([probe]), actor)) as Record<string, Record<string, unknown>>);
      } catch (error) {
        if (isForbidden(error)) return [];
        throw error;
      }
    }),
  );
  return separate.flat();
}
