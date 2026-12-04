"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { ChevronRightIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import type { HierarchyNodeBase } from "@/modules/shared/entities/hierarchy";
import { cn } from "@/lib/utils";
import { useErrorText } from "../forms/use-error-text";
import type { HierarchyController } from "./use-hierarchy";

/** The width of one level of indentation: a guide line and the space next to it. */
const LEVEL_WIDTH = "w-5";

/**
 * A lazy tree of records (organizations in organizations, wards in a building). It draws what `useHierarchy` has
 * loaded and follows the WAI-ARIA tree pattern: one tab stop, arrow keys move (Up and Down between rows, Right opens
 * or goes to the first child, Left closes or goes to the parent), Home and End jump, Enter selects. The caller
 * decides what a row says (`renderNode`) and what its menu offers (`renderActions`).
 */
export function HierarchyTree<Node extends HierarchyNodeBase>({
  tree,
  label,
  renderNode,
  renderActions,
  selectedId,
  onSelect,
  empty,
}: {
  tree: HierarchyController<Node>;
  /** Accessible name of the tree. */
  label: string;
  /** The text and badges of a row, after the arrow. */
  renderNode: (node: Node) => ReactNode;
  /** A menu or buttons at the end of a row. */
  renderActions?: (node: Node) => ReactNode;
  selectedId?: string | null;
  /** Called when a row is clicked or Enter is pressed on it. Without it a click opens or closes the node. */
  onSelect?: (node: Node) => void;
  /** Shown instead of the tree when there is nothing at all. */
  empty?: ReactNode;
}) {
  const t = useTranslations("fhirForm.hierarchy");
  const text = useErrorText();
  const containerRef = useRef<HTMLDivElement>(null);
  const [focusedId, setFocusedId] = useState<string | null>(null);

  // A row selected from outside (a link, the address) is scrolled into view once, when it first appears.
  const scrolledFor = useRef<string | null>(null);
  useEffect(() => {
    if (!selectedId || scrolledFor.current === selectedId) return;
    const element = containerRef.current?.querySelector<HTMLElement>(`[data-tree-id="${CSS.escape(selectedId)}"]`);
    if (!element) return;
    scrolledFor.current = selectedId;
    element.scrollIntoView({ block: "nearest" });
  }, [selectedId, tree.items]);

  const rows = tree.items.flatMap((item) => (item.kind === "node" ? [item.row] : []));
  // The one row that can be reached with Tab: the one last focused, else the selected one, else the first.
  const tabStopId = [focusedId, selectedId].find((id) => id && rows.some((row) => row.node.id === id)) ?? rows[0]?.node.id;

  if (tree.isEmpty && empty) return <>{empty}</>;

  function focusRow(id: string) {
    setFocusedId(id);
    containerRef.current?.querySelector<HTMLElement>(`[data-tree-id="${CSS.escape(id)}"]`)?.focus();
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    // Only when the row itself has focus: keys inside its menu belong to the menu.
    const target = event.target as HTMLElement;
    const id = target.dataset.treeId;
    if (!id || target.getAttribute("role") !== "treeitem") return;
    const index = rows.findIndex((row) => row.node.id === id);
    const current = rows[index];
    if (!current) return;
    const opened = tree.expanded.has(id) && current.node.childCount > 0;

    switch (event.key) {
      case "ArrowDown":
        if (rows[index + 1]) focusRow(rows[index + 1].node.id);
        break;
      case "ArrowUp":
        if (rows[index - 1]) focusRow(rows[index - 1].node.id);
        break;
      case "ArrowRight":
        if (current.node.childCount > 0) {
          if (!opened) tree.toggle(current.node);
          else if (rows[index + 1]?.parentId === id) focusRow(rows[index + 1].node.id);
        }
        break;
      case "ArrowLeft":
        if (opened) tree.toggle(current.node);
        else if (current.parentId) focusRow(current.parentId);
        break;
      case "Home":
        if (rows[0]) focusRow(rows[0].node.id);
        break;
      case "End":
        if (rows.at(-1)) focusRow(rows.at(-1)!.node.id);
        break;
      case "Enter":
      case " ":
        if (onSelect) onSelect(current.node);
        else tree.toggle(current.node);
        break;
      default:
        return;
    }
    event.preventDefault();
  }

  return (
    <div ref={containerRef} role="tree" aria-label={label} aria-busy={tree.expandingAll || undefined} onKeyDown={onKeyDown} className="flex flex-col gap-px">
      {tree.items.map((item) => {
        if (item.kind === "loading") {
          return (
            <div key={item.key} role="presentation" className="flex items-center gap-2 py-1.5" style={{ paddingInlineStart: `calc(${item.level} * 1.25rem + 2rem)` }}>
              <Skeleton className="h-4 w-48 max-w-full" />
              <span className="sr-only">{t("loading")}</span>
            </div>
          );
        }
        if (item.kind === "error") {
          return (
            <div key={item.key} role="presentation" className="flex flex-wrap items-center gap-2 py-1.5 text-sm text-destructive" style={{ paddingInlineStart: `calc(${item.level} * 1.25rem + 2rem)` }}>
              <span>{text.code(item.error)}</span>
              <Button type="button" variant="outline" size="xs" onClick={() => tree.retry(item.parentId)}>
                {t("retry")}
              </Button>
            </div>
          );
        }
        if (item.kind === "more") {
          return (
            <div key={item.key} role="presentation" className="py-1" style={{ paddingInlineStart: `calc(${item.level} * 1.25rem + 2rem)` }}>
              <Button type="button" variant="ghost" size="xs" disabled={item.loading} onClick={() => tree.loadMore(item.parentId)}>
                {item.loading ? <Spinner /> : null}
                {t("showMore", { count: item.remaining })}
              </Button>
            </div>
          );
        }

        const { node, level, posInSet, setSize } = item.row;
        const hasChildren = node.childCount > 0;
        const isOpen = tree.expanded.has(node.id);
        const isSelected = selectedId === node.id;
        return (
          <div
            key={item.key}
            role="treeitem"
            data-tree-id={node.id}
            aria-level={level + 1}
            aria-posinset={posInSet}
            aria-setsize={setSize}
            aria-selected={onSelect ? isSelected : undefined}
            aria-expanded={hasChildren ? isOpen : undefined}
            tabIndex={node.id === tabStopId ? 0 : -1}
            onFocus={(event) => {
              if (event.target === event.currentTarget) setFocusedId(node.id);
            }}
            onClick={() => (onSelect ? onSelect(node) : hasChildren && tree.toggle(node))}
            className={cn(
              "group flex cursor-pointer items-center gap-1 rounded-md pe-1 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/60",
              isSelected ? "bg-accent text-accent-foreground" : "hover:bg-muted/60",
            )}
          >
            {/* One guide line per level, as tall as the row, so the lines join into a rule down each branch. */}
            {Array.from({ length: level }, (_, index) => (
              <span key={index} aria-hidden="true" className={cn("ms-2 self-stretch border-s border-border", LEVEL_WIDTH)} />
            ))}
            {hasChildren ? (
              <button
                type="button"
                tabIndex={-1}
                aria-label={t(isOpen ? "collapse" : "expand", { name: node.name })}
                onClick={(event) => {
                  event.stopPropagation();
                  tree.toggle(node);
                }}
                className="flex size-6 shrink-0 items-center justify-center rounded text-muted-foreground hover:bg-muted"
              >
                <ChevronRightIcon className={cn("size-4 transition-transform rtl:rotate-180", isOpen && "rotate-90 rtl:rotate-90")} aria-hidden="true" />
              </button>
            ) : (
              <span aria-hidden="true" className="size-6 shrink-0" />
            )}
            <div className="flex min-w-0 flex-1 items-center gap-2 py-1.5">{renderNode(node)}</div>
            {renderActions ? (
              // Clicks and keys inside the menu must not select or open the row.
              <div className="shrink-0" onClick={(event) => event.stopPropagation()}>
                {renderActions(node)}
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
