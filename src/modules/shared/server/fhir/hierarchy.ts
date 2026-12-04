import { z } from "zod";
import type { Actor } from "@/modules/shared/entities/auth/actor";
import { HIERARCHY_PAGE_SIZE, type DependencyMode, type DependencyReport, type HierarchyContext, type HierarchyNodeBase, type HierarchyPage } from "@/modules/shared/entities/hierarchy";
import type { GraphQLClient, GraphQLOperation } from "@/modules/shared/server/graphql";

/**
 * What a resource that forms a tree through `partOf` offers (Organization, Location). The gateway does the
 * searching: `partof=<ref>` for the children, `partof:missing=true` for the roots, `partof:below=<ref>` for
 * everything inside, and `_include:iterate=<Type>:partof` for the whole chain of parents in one read.
 */
export interface HierarchyTree<Node extends HierarchyNodeBase> {
  /** The records directly inside `parentId` (the roots when null), by name, one page. Each knows how many it holds. */
  listChildren(actor: Actor, parentId: string | null, offset: number): Promise<HierarchyPage<Node>>;
  /** Ids of everything inside a record (not itself), up to a cap; `truncated` says the cap was reached. */
  descendantIds(actor: Actor, id: string): Promise<{ ids: string[]; truncated: boolean }>;
  /** Ids from the top parent down to the record's own parent (not the record itself). */
  ancestorIds(actor: Actor, id: string): Promise<string[]>;
}

/** A tree resource that can also give one record together with its place in the tree, in one request. */
export interface HierarchyContextual<Node extends HierarchyNodeBase, Entity> {
  getContext(actor: Actor, id: string): Promise<HierarchyContext<Entity, Node>>;
}

/** A resource that can say what still depends on a record, so it is not deactivated or deleted from under them. */
export interface DependencyCheckable {
  dependencies(actor: Actor, id: string, mode: DependencyMode): Promise<DependencyReport>;
}

/** How deep and how wide the "everything inside" read goes: a hospital is nowhere near this, a bug or a loop would be. */
export const MAX_DESCENDANTS = 1000;
export const DESCENDANT_PAGE = 100;

/** `Location/12` -> "12" (only when it is a reference to that resource type), else undefined. */
export function idFromReference(reference: string | null | undefined, type: string): string | undefined {
  if (!reference) return undefined;
  const match = new RegExp(`^${type}/([A-Za-z0-9\-.]{1,64})$`).exec(reference.trim());
  return match?.[1];
}

/** The parents of a record in order, from the top down to its own parent, given the unordered set the gateway returned. */
export function orderAncestors<Node extends { id: string; partOfId?: string }>(parentId: string | undefined, included: readonly Node[]): Node[] {
  const byId = new Map(included.map((node) => [node.id, node]));
  const chain: Node[] = [];
  const seen = new Set<string>();
  let next = parentId ? byId.get(parentId) : undefined;
  // `seen` stops a loop in bad data from running forever.
  while (next && !seen.has(next.id)) {
    seen.add(next.id);
    chain.unshift(next);
    next = next.partOfId ? byId.get(next.partOfId) : undefined;
  }
  return chain;
}

/** The next page offset, or null when this page reached the end. */
export const nextOffset = (offset: number, received: number, total: number): number | null => (offset + received < total ? offset + received : null);

interface CountConfig {
  /** GraphQL search field, e.g. `searchFhirLocations`. */
  searchField: string;
  /** FHIR resource type, e.g. `Location`. */
  type: string;
}

/**
 * One GraphQL request that counts the children of many records: an aliased `total` per record, so a page of 50 nodes
 * costs one round trip, not 50. Ids come from the gateway, and still go as variables, never into the document text.
 */
export function childCountsOperation(config: CountConfig, ids: readonly string[]): GraphQLOperation<Record<string, { total?: number | null }>> {
  const declarations = ids.map((_, index) => `$p${index}: String!`).join(", ");
  const fields = ids.map((_, index) => `n${index}: ${config.searchField}(params: [{ name: "partof", value: $p${index} }], count: 1, total: ACCURATE) { total }`).join("\n  ");
  return {
    name: "ChildCounts",
    query: `query ChildCounts(${declarations}) {\n  ${fields}\n}`,
    variables: Object.fromEntries(ids.map((id, index) => [`p${index}`, `${config.type}/${id}`])),
    schema: z.object(Object.fromEntries(ids.map((_, index) => [`n${index}`, z.object({ total: z.number().nullish() })]))),
  };
}

/** The nodes with their child counts filled in (one request for all of them). A node `skip` says is a leaf is not asked about. */
export async function withChildCounts<Node extends HierarchyNodeBase>(
  gateway: GraphQLClient,
  actor: Actor,
  config: CountConfig,
  nodes: readonly Node[],
  skip: (node: Node) => boolean = () => false,
): Promise<Node[]> {
  const asked = nodes.filter((node) => !skip(node));
  if (asked.length === 0) return [...nodes];
  const data = await gateway.execute(childCountsOperation(config, asked.map((node) => node.id)), actor);
  const counts = new Map(asked.map((node, index) => [node.id, data[`n${index}`]?.total ?? 0]));
  return nodes.map((node) => ({ ...node, childCount: counts.get(node.id) ?? 0 }));
}

export { HIERARCHY_PAGE_SIZE };
