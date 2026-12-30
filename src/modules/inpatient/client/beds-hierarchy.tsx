"use client";

import { useMemo, useState, useTransition, type ReactNode } from "react";
import { ArrowRightLeftIcon, ChevronRightIcon, EyeIcon, MoreHorizontalIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useQueryState } from "nuqs";
import { Badge, type badgeVariants } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { toast } from "@/components/ui/toast";
import { Link, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { buildTree, unitsIn as allUnitsIn, type TreeNode } from "@/modules/shared/client/admission/place-tree";
import { useDateTime } from "@/modules/shared/client/datetime/use-date-time";
import { QuickViewDrawer } from "@/modules/shared/client/quick-view";
import { SETTABLE_BED_STATUSES, type Admission, type Occupancy } from "@/modules/shared/entities/admission";
import type { BedRow } from "../entities/beds";
import { inpatientPaths } from "../entities/paths";
import type { transferAdmissionAction } from "../server/actions/admissions";
import type { setBedStatusAction } from "../server/actions/beds";
import { AdmissionDetails } from "./admission-details";
import { TransferDialog } from "./transfer-dialog";

const TONE: Record<Occupancy, NonNullable<Parameters<typeof badgeVariants>[0]>["variant"]> = { free: "success", occupied: "warning", unavailable: "caution" };

type Node = TreeNode<BedRow>;

/** The status wording of a bed or room: its own v2-0116 code, else free. */
const statusKeyOf = (row: BedRow) => (row.statusCode || "U") as "U" | "O" | "H" | "C" | "I" | "K";

/** The beds and rooms a patient can be given in a node: a bed inside a room is part of the room, so it is not counted. */
const unitsIn = (node: Node) => allUnitsIn(node).filter((unit) => !unit.inRoom);

function findNode(nodes: Node[], id: string): Node | null {
  for (const node of nodes) {
    if (node.id === id) return node;
    const inside = findNode(node.children, id);
    if (inside) return inside;
  }
  return null;
}

/**
 * The wards, rooms and beds as a hierarchy (block, floor, ward or room, bed) with the place chosen in the address
 * (`?selected=`), and on the right what is there: its status, the patient in it and for how long, the beds of a room.
 * A patient who is in a place can be moved from here.
 */
export function BedsHierarchy({ rows, statusAction, transferAction }: { rows: BedRow[]; statusAction: typeof setBedStatusAction; transferAction: typeof transferAdmissionAction }) {
  const t = useTranslations("inpatient.beds");
  const [selectedId, setSelectedId] = useQueryState("selected", { defaultValue: "", shallow: true, history: "replace" });
  const [closed, setClosed] = useState<ReadonlySet<string>>(new Set());
  const tree = useMemo(() => buildTree(rows), [rows]);
  const selected = selectedId ? findNode(tree, selectedId) : null;

  const toggle = (id: string) =>
    setClosed((previous) => {
      const next = new Set(previous);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  const row = (node: Node, depth: number): ReactNode => {
    const place = node.place;
    const hasChildren = node.children.length > 0;
    const open = !closed.has(node.id);
    const units = unitsIn(node);
    const free = units.filter((unit) => unit.occupancy === "free").length;
    const isSelected = node.id === selectedId;
    return (
      <li key={node.id} role="none">
        <div role="treeitem" aria-expanded={hasChildren ? open : undefined} aria-selected={isSelected} className="flex items-center gap-1" style={{ paddingInlineStart: `${depth * 1.25}rem` }}>
          {hasChildren ? (
            <button type="button" onClick={() => toggle(node.id)} aria-label={open ? t("collapse", { name: node.name }) : t("expand", { name: node.name })} className="flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-muted">
              <ChevronRightIcon className={cn("size-4 transition-transform", open && "rotate-90")} aria-hidden="true" />
            </button>
          ) : (
            <span className="size-6 shrink-0" aria-hidden="true" />
          )}
          <button
            type="button"
            onClick={() => setSelectedId(node.id)}
            className={cn(
              "flex min-w-0 flex-1 items-center justify-between gap-3 rounded-md px-2 py-1.5 text-start text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring",
              isSelected ? "bg-primary/10 font-medium" : "hover:bg-muted",
              !place && "font-medium",
            )}
          >
            <span className="flex min-w-0 items-center gap-2">
              <span className="truncate">{node.name}</span>
              {place ? <Badge variant="outline">{t(`kinds.${place.kind}`)}</Badge> : null}
            </span>
            <span className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground">
              {place && place.kind !== "wa" && !place.inRoom ? (
                <>
                  {place.occupant ? <span className="max-w-32 truncate">{place.occupant.name}</span> : null}
                  <Badge variant={TONE[place.occupancy]}>{t(`statuses.${statusKeyOf(place)}`)}</Badge>
                </>
              ) : units.length > 0 ? (
                t("detail.free", { free, total: units.length })
              ) : null}
            </span>
          </button>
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
    <div className="grid gap-4 lg:grid-cols-[minmax(20rem,28rem)_1fr]">
      <div className="max-h-[70vh] overflow-y-auto rounded-lg border bg-card p-2">
        <ul role="tree" aria-label={t("treeLabel")} className="flex flex-col gap-0.5">
          {tree.map((node) => row(node, 0))}
        </ul>
      </div>
      <div className="rounded-lg border bg-card p-5">
        {selected ? <PlaceDetail key={selected.id} node={selected} statusAction={statusAction} transferAction={transferAction} /> : <p className="text-sm text-muted-foreground">{t("detail.empty")}</p>}
      </div>
    </div>
  );
}

function PlaceDetail({ node, statusAction, transferAction }: { node: Node; statusAction: typeof setBedStatusAction; transferAction: typeof transferAdmissionAction }) {
  const t = useTranslations("inpatient.beds");
  const stays = useTranslations("inpatient.stays");
  const clock = useDateTime();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [transferring, setTransferring] = useState(false);
  const [viewing, setViewing] = useState(false);
  const place = node.place;
  const units = unitsIn(node);
  const free = units.filter((unit) => unit.occupancy === "free").length;
  const occupant = place?.occupant ?? null;
  const roomBeds = place?.kind === "ro" ? node.children.flatMap((child) => (child.place ? [child.place] : [])) : [];

  const duration = (minutes: number) => {
    if (minutes >= 1440) return t("duration.days", { n: Math.floor(minutes / 1440) });
    if (minutes >= 60) return t("duration.hours", { n: Math.floor(minutes / 60) });
    return t("duration.minutes", { n: minutes });
  };

  const setStatus = (status: (typeof SETTABLE_BED_STATUSES)[number]) =>
    start(async () => {
      if (!place) return;
      const result = await statusAction({ placeId: place.id, status });
      if (result?.serverError || result?.validationErrors) {
        toast.add({ type: "error", title: result.serverError?.detail ?? t("failed") });
        return;
      }
      toast.add({ type: "success", title: t("done", { name: place.name }) });
      router.refresh();
    });

  const parents = place?.path.map((step) => step.name).join(" › ");

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-lg font-semibold">{node.name}</h2>
          {place ? <Badge variant="outline">{t(`kinds.${place.kind}`)}</Badge> : null}
          {place && place.kind !== "wa" && !place.inRoom ? <Badge variant={TONE[place.occupancy]}>{t(`statuses.${statusKeyOf(place)}`)}</Badge> : null}
        </div>
        {parents ? <p className="text-sm text-muted-foreground">{parents}</p> : null}
        {!place || place.kind === "wa" ? <p className="text-sm text-muted-foreground">{t("detail.free", { free, total: units.length })}</p> : null}
      </header>

      {place && place.kind !== "wa" && !place.inRoom ? (
        <section className="flex flex-col gap-3 border-t pt-4" aria-label={t("detail.patient")}>
          <h3 className="text-sm font-semibold">{t("detail.patient")}</h3>
          {occupant ? (
            <>
              <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
                <Field label={t("detail.patient")}>
                  <Link href={inpatientPaths.patient(occupant.patientId)} className="font-medium underline-offset-4 hover:underline">
                    {occupant.name}
                  </Link>
                </Field>
                <Field label={t("detail.since")}>{occupant.since ? clock.dateTime(occupant.since) : "-"}</Field>
                <Field label={t("detail.stayLength")}>{occupant.since ? duration(occupant.minutes) : "-"}</Field>
              </dl>
              <div className="flex flex-wrap gap-2">
                <Button type="button" size="sm" onClick={() => setTransferring(true)}>
                  <ArrowRightLeftIcon aria-hidden="true" />
                  {t("detail.transfer")}
                </Button>
                <Button type="button" size="sm" variant="outline" onClick={() => setViewing(true)}>
                  <EyeIcon aria-hidden="true" />
                  {t("detail.viewStay")}
                </Button>
              </div>
            </>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <p className="text-sm text-muted-foreground">{t("detail.noPatient")}</p>
              <DropdownMenu>
                <DropdownMenuTrigger render={<Button type="button" variant="outline" size="sm" disabled={pending} aria-label={t("setFor", { name: place.name })} />}>
                  {t("detail.setStatus")}
                  <MoreHorizontalIcon aria-hidden="true" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="min-w-44">
                  {SETTABLE_BED_STATUSES.filter((status) => status !== (place.statusCode || "U")).map((status) => (
                    <DropdownMenuItem key={status} onClick={() => setStatus(status)}>
                      {t(`statuses.${status}`)}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )}
        </section>
      ) : null}

      {roomBeds.length > 0 ? (
        <section className="flex flex-col gap-2 border-t pt-4" aria-label={t("detail.bedsInRoom")}>
          <h3 className="text-sm font-semibold">{t("detail.bedsInRoom")}</h3>
          <ul className="flex flex-col gap-1 text-sm">
            {roomBeds.map((bed) => (
              <li key={bed.id}>{bed.name}</li>
            ))}
          </ul>
        </section>
      ) : null}

      {transferring && occupant ? (
        <TransferDialog stay={{ encounterId: occupant.encounterId, patientName: occupant.name, placeName: node.name }} action={transferAction} onClose={() => setTransferring(false)} />
      ) : null}
      {viewing && occupant ? (
        <QuickViewDrawer<Admission>
          open={viewing}
          onOpenChange={setViewing}
          endpoint={`/api/inpatient/admissions/${encodeURIComponent(occupant.encounterId)}`}
          title={stays("view.title", { name: occupant.name })}
          reference={`Encounter/${occupant.encounterId}`}
          render={(entity) => <AdmissionDetails admission={entity} />}
        />
      ) : null}
    </div>
  );
}

function Field({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 text-sm">{children}</dd>
    </div>
  );
}
