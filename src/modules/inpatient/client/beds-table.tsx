"use client";
// The table object is stable while its rows change: opt out of the React Compiler's caching.
"use no memo";

import { useMemo, useTransition } from "react";
import { MoreHorizontalIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Badge, type badgeVariants } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { toast } from "@/components/ui/toast";
import { Link, useRouter } from "@/i18n/navigation";
import { DataTable, DataTableColumnHeader, DataTableToolbar, DataTableUrlFilters, createDataTableColumnHelper, useDataTable } from "@/modules/shared/client/table";
import { SETTABLE_BED_STATUSES, type Occupancy } from "@/modules/shared/entities/admission";
import { BED_FILTER_STATES, type BedRow } from "../entities/beds";
import { inpatientPaths } from "../entities/paths";
import type { setBedStatusAction } from "../server/actions/beds";

const helper = createDataTableColumnHelper<BedRow>();
const getRowId = (row: BedRow) => row.id;
const dash = <span className="text-muted-foreground">-</span>;
const TONE: Record<Occupancy, NonNullable<Parameters<typeof badgeVariants>[0]>["variant"]> = { free: "success", occupied: "warning", unavailable: "caution" };

/** The wards, rooms and beds with who is in each. A bed with no patient can be marked free, being cleaned, closed or isolated. */
export function BedsTable({ rows, action }: { rows: BedRow[]; action: typeof setBedStatusAction }) {
  const t = useTranslations("inpatient.beds");
  const router = useRouter();
  const [pending, start] = useTransition();

  const setStatus = (row: BedRow, status: (typeof SETTABLE_BED_STATUSES)[number]) =>
    start(async () => {
      const result = await action({ placeId: row.id, status });
      if (result?.serverError || result?.validationErrors) {
        toast.add({ type: "error", title: result.serverError?.detail ?? t("failed") });
        return;
      }
      toast.add({ type: "success", title: t("done", { name: row.name }) });
      router.refresh();
    });

  const columns = useMemo(
    () =>
      helper.columns([
        helper.accessor("name", {
          header: ({ column }) => <DataTableColumnHeader column={column} title={t("columns.place")} />,
          cell: (info) => (
            <span className="flex flex-col">
              <span className="font-medium">{info.getValue()}</span>
              {info.row.original.parent ? <span className="text-xs text-muted-foreground">{t("inside", { parent: info.row.original.parent })}</span> : null}
            </span>
          ),
          meta: { label: t("columns.place"), card: "title" as const },
        }),
        helper.accessor("kind", {
          header: t("columns.kind"),
          cell: (info) => <Badge variant="outline">{t(`kinds.${info.getValue()}`)}</Badge>,
          enableSorting: false,
          meta: { label: t("columns.kind"), card: "badge" as const },
        }),
        helper.accessor((row) => (row.kind !== "wa" ? row.occupancy : ""), {
          id: "status",
          header: t("columns.status"),
          cell: (info) => {
            const row = info.row.original;
            if (row.kind === "wa") return dash;
            return <Badge variant={TONE[row.occupancy]}>{row.statusCode ? t(`statuses.${row.statusCode}` as never) : t("statuses.U")}</Badge>;
          },
          enableSorting: false,
          meta: { label: t("columns.status"), card: "badge" as const },
        }),
        helper.accessor((row) => row.occupant?.name ?? "", {
          id: "patient",
          header: t("columns.patient"),
          cell: (info) => {
            const occupant = info.row.original.occupant;
            return occupant ? (
              <Link href={inpatientPaths.patient(occupant.patientId)} className="font-medium underline-offset-4 hover:underline">
                {occupant.name}
              </Link>
            ) : (
              dash
            );
          },
          enableSorting: false,
          meta: { label: t("columns.patient") },
        }),
        helper.display({
          id: "actions",
          header: () => <span className="sr-only">{t("columns.actions")}</span>,
          cell: (info) => {
            const row = info.row.original;
            if (row.kind === "wa" || row.occupant) return null;
            return (
              <DropdownMenu>
                <DropdownMenuTrigger render={<Button type="button" variant="outline" size="sm" disabled={pending} aria-label={t("setFor", { name: row.name })} />}>
                  {t("set")}
                  <MoreHorizontalIcon aria-hidden="true" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="min-w-44">
                  {SETTABLE_BED_STATUSES.filter((status) => status !== (row.statusCode || "U")).map((status) => (
                    <DropdownMenuItem key={status} onClick={() => setStatus(row, status)}>
                      {t(`statuses.${status}`)}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            );
          },
          enableSorting: false,
          meta: { label: t("columns.actions"), card: "footer" as const },
        }),
      ]),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t, pending],
  );

  const table = useDataTable({ columns, data: rows, getRowId });

  return (
    <DataTable
      table={table}
      label={t("title")}
      grid
      emptyState={rows.length === 0 ? <p className="p-8 text-center text-sm text-muted-foreground">{t("empty")}</p> : undefined}
      toolbar={
        <DataTableToolbar table={table} searchPlaceholder={t("searchPlaceholder")}>
          {/* The filters are in the address: the server reads and sends only the matching places. */}
          <DataTableUrlFilters
            filters={[
              { kind: "list", param: "status", title: t("columns.status"), options: BED_FILTER_STATES.map((value) => ({ value, label: t(`filter.${value}`) })) },
              { kind: "list", param: "kind", title: t("columns.kind"), options: (["wa", "ro", "bd"] as const).map((value) => ({ value, label: t(`kinds.${value}`) })) },
            ]}
          />
        </DataTableToolbar>
      }
    />
  );
}
