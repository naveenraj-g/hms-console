/**
 * Shared types of the hierarchy views (a tree of records joined by FHIR `partOf`: an organization inside another,
 * a ward inside a building). Plain data, no framework imports.
 */

/** How many children one request returns for a node of the tree. More are loaded with "show more". */
export const HIERARCHY_PAGE_SIZE = 50;

/** What every tree node has, whatever the resource. A node is a short summary: the full record is read when opened. */
export interface HierarchyNodeBase {
  id: string;
  name: string;
  /** The parent's id (the FHIR `partOf`), when it has one. */
  partOfId?: string;
  /** How many records are directly inside it: 0 means it is a leaf and has no expand arrow. */
  childCount: number;
}

/** One page of the children of a node (or of the roots). */
export interface HierarchyPage<Node> {
  nodes: Node[];
  total: number;
  /** Offset of the next page, or null on the last one. */
  nextOffset: number | null;
}

/** One record, its place in the tree and what is directly inside it, read together. */
export interface HierarchyContext<Entity, Node> {
  entity: Entity;
  /** The record as FHIR JSON (for the JSON tab). */
  fhir: Record<string, unknown>;
  /** From the top parent down to the record's own parent; empty for a root. */
  ancestors: Node[];
  children: HierarchyPage<Node>;
}

/** Why a record cannot be deactivated or deleted: what the check looks for (a translation key suffix), and how many records there are. */
export interface DependencyGroup {
  /** What kind of record depends on it, e.g. "child", "service", "occupiedBed". */
  kind: string;
  /** How many there are in all; `items` holds only the first few. */
  total: number;
  items: DependencyItem[];
}

/** One record that depends on the one being changed. */
export interface DependencyItem {
  id: string;
  name: string;
  /** Where to look at it (a path without the language); absent when this app has no page for it. */
  href?: string;
}

/** What depends on a record. Empty groups are left out, so no groups means it can be changed freely. */
export interface DependencyReport {
  groups: DependencyGroup[];
}

/** What is being checked: turning the record off (only what is still active matters) or removing it (everything that points at it matters). */
export type DependencyMode = "deactivate" | "delete";
export const DEPENDENCY_MODES: readonly DependencyMode[] = ["deactivate", "delete"];

/** How many records of each kind the report lists by name. */
export const DEPENDENCY_SAMPLE = 5;
