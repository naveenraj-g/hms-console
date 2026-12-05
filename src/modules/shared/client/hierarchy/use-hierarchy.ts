"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ActionError } from "@/modules/shared/entities/errors";
import type { HierarchyNodeBase, HierarchyPage } from "@/modules/shared/entities/hierarchy";

const ROOT = "root";

/** "Expand all" stops loading once this many records are on screen: a very large tree is opened branch by branch. */
export const EXPAND_ALL_LIMIT = 300;

/** The children of one node as loaded so far. A node whose branch is not here yet is still loading. */
interface Branch<Node> {
  nodes: Node[];
  total: number;
  nextOffset: number | null;
  status: "ready" | "loadingMore" | "error";
  error?: ActionError;
}

/** One visible node, with what a screen reader needs to announce its place. */
export interface TreeRow<Node> {
  node: Node;
  /** 0 for the top level. */
  level: number;
  /** Position among its siblings (1-based) and how many siblings there are in total. */
  posInSet: number;
  setSize: number;
  parentId: string | null;
}

/** What the tree draws, top to bottom: nodes and the small rows between them. */
export type TreeItem<Node> =
  | { kind: "node"; key: string; row: TreeRow<Node> }
  | { kind: "loading"; key: string; level: number }
  | { kind: "more"; key: string; level: number; parentId: string | null; remaining: number; loading: boolean }
  | { kind: "error"; key: string; level: number; parentId: string | null; error: ActionError };

export interface HierarchyController<Node extends HierarchyNodeBase> {
  items: TreeItem<Node>[];
  expanded: ReadonlySet<string>;
  /** True once the top level has loaded and holds nothing. */
  isEmpty: boolean;
  /** True while "expand all" is still loading branches. */
  expandingAll: boolean;
  toggle: (node: Node) => void;
  expandAll: () => Promise<void>;
  collapseAll: () => void;
  /** Loads the next page of a node's children (the top level when null). */
  loadMore: (parentId: string | null) => void;
  /** Tries a failed branch again. */
  retry: (parentId: string | null) => void;
  /** Forgets everything loaded and reads the open branches again (after something was created, edited or deleted). */
  reload: () => void;
  /** Opens a chain of ancestors (top down), loading what is needed, so a node deep in the tree can be seen. */
  reveal: (ancestorIds: readonly string[]) => void;
}

async function fetchPage<Node>(endpoint: string, parent: string, offset: number): Promise<HierarchyPage<Node>> {
  const response = await fetch(`${endpoint}?${new URLSearchParams({ parent, offset: String(offset) })}`);
  if (!response.ok) throw (await response.json().catch(() => ({ code: "NETWORK" }))) as ActionError;
  return response.json();
}

/** The visible rows from what is loaded and what is open: a depth-first walk that never follows a loop in bad data. */
function flatten<Node extends HierarchyNodeBase>(branches: Record<string, Branch<Node>>, expanded: ReadonlySet<string>): TreeItem<Node>[] {
  const items: TreeItem<Node>[] = [];
  const walk = (parentId: string | null, level: number, path: ReadonlySet<string>) => {
    const key = parentId ?? ROOT;
    const branch = branches[key];
    if (!branch) {
      items.push({ kind: "loading", key: `loading:${key}`, level });
      return;
    }
    branch.nodes.forEach((node, index) => {
      items.push({ kind: "node", key: node.id, row: { node, level, posInSet: index + 1, setSize: branch.total, parentId } });
      if (expanded.has(node.id) && node.childCount > 0 && !path.has(node.id)) walk(node.id, level + 1, new Set(path).add(node.id));
    });
    if (branch.status === "error" && branch.error) items.push({ kind: "error", key: `error:${key}`, level, parentId, error: branch.error });
    else if (branch.nextOffset !== null) {
      items.push({ kind: "more", key: `more:${key}`, level, parentId, remaining: Math.max(branch.total - branch.nodes.length, 0), loading: branch.status === "loadingMore" });
    }
  };
  walk(null, 0, new Set());
  return items;
}

/**
 * The state of a lazy tree: which branches are loaded and which nodes are open. Only the top level is read at first;
 * a node's children are read when it is opened, one page at a time. `endpoint` is a GET route taking `?parent=<id|root>
 * &offset=` and answering a `HierarchyPage`. The reads are plain requests, not TanStack Query: the hook already keeps
 * what it loaded, and a cache could only show a tree that does not match a record just edited. `reload()` starts over.
 */
export function useHierarchy<Node extends HierarchyNodeBase>(endpoint: string): HierarchyController<Node> {
  const [branches, setBranches] = useState<Record<string, Branch<Node>>>({});
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(new Set());
  const [expandingAll, setExpandingAll] = useState(false);
  // Bumped by `reload()`: an answer that arrives for an older generation is thrown away.
  const generation = useRef(0);
  const branchesRef = useRef(branches);
  useEffect(() => {
    branchesRef.current = branches;
  });

  const loadBranch = useCallback(
    async (parentId: string | null, offset = 0): Promise<HierarchyPage<Node> | null> => {
      const key = parentId ?? ROOT;
      const started = generation.current;
      try {
        const page = await fetchPage<Node>(endpoint, key, offset);
        if (started !== generation.current) return null;
        setBranches((previous) => ({
          ...previous,
          [key]: { nodes: offset === 0 ? page.nodes : [...(previous[key]?.nodes ?? []), ...page.nodes], total: page.total, nextOffset: page.nextOffset, status: "ready" },
        }));
        return page;
      } catch (error) {
        if (started !== generation.current) return null;
        setBranches((previous) => ({
          ...previous,
          [key]: { nodes: previous[key]?.nodes ?? [], total: previous[key]?.total ?? 0, nextOffset: previous[key]?.nextOffset ?? null, status: "error", error: error as ActionError },
        }));
        return null;
      }
    },
    [endpoint],
  );

  const expandedRef = useRef(expanded);
  useEffect(() => {
    expandedRef.current = expanded;
  });

  // The top level is read when the tree appears. With Cache Components a page you leave is hidden, not unmounted, and its
  // state is kept; this effect runs again when it is shown again. So the branches that are open are read again too: a record
  // may have been added, edited or deleted while the tree was out of sight. (On the first appearance nothing is open yet.)
  useEffect(() => {
    void loadBranch(null);
    for (const id of expandedRef.current) void loadBranch(id);
  }, [loadBranch]);

  const items = useMemo(() => flatten(branches, expanded), [branches, expanded]);
  const isEmpty = branches[ROOT]?.status === "ready" && branches[ROOT].nodes.length === 0;

  const toggle = useCallback(
    (node: Node) => {
      const opening = !expanded.has(node.id);
      setExpanded((previous) => {
        const next = new Set(previous);
        if (opening) next.add(node.id);
        else next.delete(node.id);
        return next;
      });
      if (opening && !branchesRef.current[node.id]) void loadBranch(node.id);
    },
    [expanded, loadBranch],
  );

  const collapseAll = useCallback(() => setExpanded(new Set()), []);

  const expandAll = useCallback(async () => {
    setExpandingAll(true);
    try {
      const open = new Set<string>();
      const known: Record<string, Node[]> = Object.fromEntries(Object.entries(branchesRef.current).map(([key, branch]) => [key, branch.nodes]));
      let count = Object.values(known).reduce((sum, nodes) => sum + nodes.length, 0);
      // Breadth first: open every node that holds something, loading the branches not read yet, until the limit.
      const queue = (known[ROOT] ?? []).filter((node) => node.childCount > 0);
      while (queue.length > 0 && count < EXPAND_ALL_LIMIT) {
        const node = queue.shift()!;
        open.add(node.id);
        let children = known[node.id];
        if (!children) {
          const page = await loadBranch(node.id);
          children = page?.nodes ?? [];
          known[node.id] = children;
          count += children.length;
        }
        queue.push(...children.filter((child) => child.childCount > 0));
      }
      setExpanded((previous) => new Set([...previous, ...open]));
    } finally {
      setExpandingAll(false);
    }
  }, [loadBranch]);

  const loadMore = useCallback(
    (parentId: string | null) => {
      const key = parentId ?? ROOT;
      const branch = branchesRef.current[key];
      if (!branch || branch.nextOffset === null || branch.status === "loadingMore") return;
      setBranches((previous) => (previous[key] ? { ...previous, [key]: { ...previous[key], status: "loadingMore" } } : previous));
      void loadBranch(parentId, branch.nextOffset);
    },
    [loadBranch],
  );

  const retry = useCallback(
    (parentId: string | null) => {
      const key = parentId ?? ROOT;
      const branch = branchesRef.current[key];
      const offset = branch && branch.nodes.length > 0 ? (branch.nextOffset ?? 0) : 0;
      setBranches((previous) => {
        const next = { ...previous };
        if (offset === 0) delete next[key];
        else if (next[key]) next[key] = { ...next[key], status: "loadingMore", error: undefined };
        return next;
      });
      void loadBranch(parentId, offset);
    },
    [loadBranch],
  );

  const reload = useCallback(() => {
    generation.current += 1;
    setBranches({});
    void loadBranch(null);
    for (const id of expanded) void loadBranch(id);
  }, [expanded, loadBranch]);

  const reveal = useCallback(
    (ancestorIds: readonly string[]) => {
      if (ancestorIds.length === 0) return;
      setExpanded((previous) => new Set([...previous, ...ancestorIds]));
      for (const id of ancestorIds) if (!branchesRef.current[id]) void loadBranch(id);
    },
    [loadBranch],
  );

  return { items, expanded, isEmpty, expandingAll, toggle, expandAll, collapseAll, loadMore, retry, reload, reveal };
}
