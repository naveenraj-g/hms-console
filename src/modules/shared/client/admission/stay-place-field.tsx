"use client";

import { useMemo, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { CheckIcon, ChevronRightIcon, SearchIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useController, type Control, type FieldPath, type FieldValues } from "react-hook-form";
import { Badge } from "@/components/ui/badge";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import { useErrorText } from "@/modules/shared/client/forms";
import { stayKeys } from "@/modules/shared/client/query/keys";
import type { StayPlace } from "@/modules/shared/entities/admission";
import { buildTree, filterTree, unitsIn, type TreeNode } from "./place-tree";
import type { ActionError } from "@/modules/shared/entities/errors";

async function readPlaces(signal: AbortSignal): Promise<StayPlace[]> {
  const response = await fetch("/api/encounters/stay-places", { signal });
  if (!response.ok) throw (await response.json().catch(() => ({ code: "NETWORK" }))) as ActionError;
  return ((await response.json()) as { items: StayPlace[] }).items;
}

/** The wording for a bed that is not free: its own v2-0116 status when it has a known one. */
function statusKey(place: StayPlace): "occupied" | "unavailable" | "H" | "C" | "I" | "K" {
  if (place.occupancy === "occupied") return "occupied";
  return place.statusCode === "H" || place.statusCode === "C" || place.statusCode === "I" || place.statusCode === "K" ? place.statusCode : "unavailable";
}

/**
 * Choose where a patient stays: a ward, a room or a bed, shown where it is (block, floor, ward, room) with whether it is
 * free. A bed that has a patient in it, or is being cleaned or closed, is shown but cannot be chosen. The form holds the
 * Location id under `name`; `onPicked` also gets the place.
 */
export function StayPlaceField<T extends FieldValues>({
  control,
  name,
  label,
  description,
  onPicked,
}: {
  control: Control<T>;
  name: FieldPath<T>;
  label: ReactNode;
  description?: ReactNode;
  /** Kept for callers that show the place already chosen; the tree marks it itself. */
  initialName?: string;
  onPicked?: (place: StayPlace) => void;
}) {
  const t = useTranslations("admission.place");
  const text = useErrorText();
  const field = useController({ control, name });
  const [typed, setTyped] = useState("");
  const [closed, setClosed] = useState<ReadonlySet<string>>(new Set());

  const places = useQuery({ queryKey: stayKeys.places(), queryFn: ({ signal }) => readPlaces(signal), staleTime: 15_000 });
  const tree = useMemo(() => buildTree(places.data ?? []), [places.data]);
  const needle = typed.trim().toLowerCase();
  const shown = useMemo(() => filterTree(tree, needle), [tree, needle]);

  const id = `field-${String(name).replace(/\./g, "-")}`;
  const message = text.field(field.fieldState.error?.message);
  const current = field.field.value as string;
  const chosen = places.data?.find((place) => place.id === current);

  const toggle = (nodeId: string) =>
    setClosed((previous) => {
      const next = new Set(previous);
      if (!next.delete(nodeId)) next.add(nodeId);
      return next;
    });

  const row = (node: TreeNode, depth: number): ReactNode => {
    const place = node.place;
    const beds = unitsIn(node);
    const single = place !== null && place.kind !== "wa";
    const free = beds.filter((bed) => bed.occupancy === "free").length;
    const hasChildren = node.children.length > 0;
    const open = needle !== "" || !closed.has(node.id);
    // A ward or room whose beds are all taken has nothing to give; a bed is free or not by its own status.
    const usable = place ? (single ? place.occupancy === "free" : beds.length === 0 || free > 0) : false;
    const selected = place !== null && place.id === current;
    return (
      <li key={node.id} role="none">
        <div role="treeitem" aria-expanded={hasChildren ? open : undefined} aria-selected={place ? selected : undefined} className="flex items-center gap-1" style={{ paddingInlineStart: `${depth * 1.25}rem` }}>
          {hasChildren ? (
            <button type="button" onClick={() => toggle(node.id)} aria-label={open ? t("collapse", { name: node.name }) : t("expand", { name: node.name })} className="flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-muted">
              <ChevronRightIcon className={cn("size-4 transition-transform", open && "rotate-90")} aria-hidden="true" />
            </button>
          ) : (
            <span className="size-6 shrink-0" aria-hidden="true" />
          )}
          {place ? (
            <button
              type="button"
              disabled={!usable}
              onClick={() => {
                field.field.onChange(place.id);
                onPicked?.(place);
              }}
              className={cn(
                "flex min-w-0 flex-1 items-center justify-between gap-3 rounded-md px-2 py-1.5 text-start text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring",
                selected ? "bg-primary/10 font-medium text-foreground" : "hover:bg-muted",
                !usable && "cursor-not-allowed text-muted-foreground opacity-60 hover:bg-transparent",
              )}
            >
              <span className="flex min-w-0 items-center gap-2">
                {selected ? <CheckIcon className="size-4 shrink-0 text-primary" aria-hidden="true" /> : null}
                <span className="truncate">{node.name}</span>
                <Badge variant="outline">{t(`kinds.${place.kind}`)}</Badge>
              </span>
              <span className="shrink-0 text-xs text-muted-foreground">
                {single ? (
                  <Badge variant={place.occupancy === "free" ? "outline" : "secondary"}>{place.occupancy === "free" ? t("status.free") : t(`status.${statusKey(place)}`)}</Badge>
                ) : beds.length > 0 ? (
                  t("freeBeds", { free, total: beds.length })
                ) : null}
              </span>
            </button>
          ) : (
            <span className="flex min-w-0 flex-1 items-center justify-between gap-3 px-2 py-1.5 text-sm font-medium">
              <span className="truncate">{node.name}</span>
              <span className="shrink-0 text-xs font-normal text-muted-foreground">{t("freeBeds", { free, total: beds.length })}</span>
            </span>
          )}
        </div>
        {hasChildren && open ? (
          <ul role="group" className="flex flex-col gap-0.5">
            {node.children.map((child) => row(child, depth + 1))}
          </ul>
        ) : null}
      </li>
    );
  };

  return (
    <Field data-invalid={field.fieldState.invalid || undefined}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <div className="flex flex-col gap-2 rounded-lg border bg-card p-2" aria-invalid={field.fieldState.invalid}>
        <div className="relative">
          <SearchIcon className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input
            id={id}
            type="search"
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            placeholder={t("search")}
            aria-describedby={message ? `${id}-error` : undefined}
            className="h-9 w-full rounded-md border bg-background ps-8 pe-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>
        <div className="max-h-72 overflow-y-auto">
          {places.isPending ? (
            <div className="flex items-center justify-center gap-2 p-4 text-sm text-muted-foreground">
              <Spinner /> {t("searching")}
            </div>
          ) : places.isError ? (
            <div role="alert" className="p-4 text-sm text-destructive">
              {t("error")}
            </div>
          ) : shown.length === 0 ? (
            <p className="p-4 text-center text-sm text-muted-foreground">{t("empty")}</p>
          ) : (
            <ul role="tree" aria-label={t("tree")} className="flex flex-col gap-0.5">
              {shown.map((node) => row(node, 0))}
            </ul>
          )}
        </div>
        <p className="border-t px-1 pt-2 text-sm" aria-live="polite">
          {chosen ? (
            <>
              <span className="text-muted-foreground">{t("chosen")} </span>
              <span className="font-medium">{[...chosen.path.map((step) => step.name), chosen.name].join(" › ")}</span>
            </>
          ) : (
            <span className="text-muted-foreground">{t("none")}</span>
          )}
        </p>
      </div>
      {description ? <FieldDescription>{description}</FieldDescription> : null}
      {message ? <FieldError id={`${id}-error`} errors={[{ message }]} /> : null}
    </Field>
  );
}
