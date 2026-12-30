import type { StayPlace } from "@/modules/shared/entities/admission";

/** One line of the tree: a group (block, floor) that only holds others, or a place that can be chosen. */
export interface TreeNode<P extends StayPlace = StayPlace> {
  id: string;
  name: string;
  place: P | null;
  children: TreeNode<P>[];
}

/** Builds the hierarchy from each place's path (its block, floor, ward, room), so groups need no records of their own. */
export function buildTree<P extends StayPlace>(places: P[]): TreeNode<P>[] {
  const roots: TreeNode<P>[] = [];
  const nodes = new Map<string, TreeNode<P>>();
  const ensure = (id: string, name: string, parent: TreeNode<P> | null): TreeNode<P> => {
    let node = nodes.get(id);
    if (!node) {
      node = { id, name, place: null, children: [] };
      nodes.set(id, node);
      (parent ? parent.children : roots).push(node);
    }
    return node;
  };
  // Parents first: a place is attached under its own path, which may include a ward or room that is itself a place.
  for (const place of [...places].sort((a, b) => a.path.length - b.path.length)) {
    let parent: TreeNode<P> | null = null;
    for (const step of place.path) parent = ensure(step.id, step.name, parent);
    ensure(place.id, place.name, parent).place = place;
  }
  const byName = (a: TreeNode<P>, b: TreeNode<P>) => a.name.localeCompare(b.name, undefined, { numeric: true });
  const sort = (list: TreeNode<P>[]) => {
    list.sort(byName);
    for (const node of list) sort(node.children);
  };
  sort(roots);
  return roots;
}

/** The beds and rooms that can be given to a patient inside a node (or the node itself, when it is one). */
export function unitsIn<P extends StayPlace>(node: TreeNode<P>): P[] {
  const own = node.place && node.place.kind !== "wa" ? [node.place] : [];
  return [...own, ...node.children.flatMap(unitsIn)];
}

/** Keeps the nodes that match the search and the groups above them. */
export function filterTree<P extends StayPlace>(nodes: TreeNode<P>[], needle: string): TreeNode<P>[] {
  if (!needle) return nodes;
  return nodes.flatMap((node) => {
    if (node.name.toLowerCase().includes(needle)) return [node];
    const children = filterTree(node.children, needle);
    return children.length > 0 ? [{ ...node, children }] : [];
  });
}

