"use client";
// The table object is stable while its rows change: opt out of the React Compiler's caching.
"use no memo";

import { useMemo } from "react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { useDateTime } from "@/modules/shared/client/datetime/use-date-time";
import { choiceLabel } from "@/modules/shared/client/vitals/choice-label";
import { DataTable, DataTableToolbar, createDataTableColumnHelper, useDataTable } from "@/modules/shared/client/table";
import { RoundActions } from "./round-actions";
import { ROUND_FIELDS, roundTotal, shiftOf, type Round, type RoundFieldName, type RoundValues } from "@/modules/shared/entities/stay-chart";

/** The charts the nurse's paper has, each a view of the same rounds. */
export type RoundsView = "vitals" | "bedside" | "notes" | "intake";

type ColumnId = RoundFieldName | "bloodPressure" | "consciousness" | "oxygenSupport" | "intakeTotal" | "outputTotal" | "complaints" | "remarks" | "shift" | "by";

/** The columns of each chart, in reading order. */
const VIEWS: Record<RoundsView, ColumnId[]> = {
  vitals: ["temperature", "pulse", "respiratoryRate", "bloodPressure", "spo2", "oxygenFlow", "oxygenSupport", "weight", "by"],
  bedside: ["temperature", "pulse", "respiratoryRate", "bloodPressure", "spo2", "consciousness", "intakeTotal", "outputTotal", "remarks", "by"],
  notes: ["complaints", "remarks", "temperature", "pulse", "respiratoryRate", "bloodPressure", "spo2", "oxygenFlow", "gcs", "painScore", "by"],
  intake: ["shift", "intakeOral", "intakeIv", "intakeTotal", "outputUrine", "outputDrain", "outputOther", "outputTotal", "by"],
};

/** What makes a round belong on a chart: it has at least one of these. */
const BELONGS: Record<RoundsView, (keyof RoundValues)[]> = {
  vitals: ["temperature", "pulse", "respiratoryRate", "systolic", "diastolic", "spo2", "oxygenFlow", "oxygenSupport", "weight"],
  bedside: ["temperature", "pulse", "respiratoryRate", "systolic", "diastolic", "spo2", "consciousness", "intakeOral", "intakeIv", "outputUrine", "outputDrain", "outputOther", "remarks"],
  notes: ["complaints", "remarks", "temperature", "pulse", "respiratoryRate", "systolic", "diastolic", "spo2", "oxygenFlow", "gcs", "painScore"],
  intake: ["intakeOral", "intakeIv", "outputUrine", "outputDrain", "outputOther"],
};

const unitOf = (name: RoundFieldName) => ROUND_FIELDS.find((field) => field.name === name)!.unit;
const helper = createDataTableColumnHelper<Round>();
const getRowId = (round: Round) => round.id;
const dash = <span className="text-muted-foreground">-</span>;

/** The rounds that belong on a chart (a round that is only a shift report is not a row of the vitals). */
export const roundsFor = (rounds: Round[], view: RoundsView): Round[] => rounds.filter((round) => BELONGS[view].some((name) => round.values[name] !== ""));

/**
 * One chart of the paper as a table (or cards), newest first. `viewBase` is the route that answers one round (the quick view);
 * `editHref` (the nurse's, while the stay is open) makes each row's "Change" link, and must keep its identity between renders
 * (`useCallback`), because a new function rebuilds the columns.
 */
export function RoundsTable({ rounds, view, viewBase, day, editHref }: { rounds: Round[]; view: RoundsView; viewBase: string; day: string; editHref?: (roundId: string) => string }) {
  const t = useTranslations("stayChart");
  const tf = useTranslations("stayChart.fields");
  const tv = useTranslations("vitals");
  const clock = useDateTime();

  const rows = useMemo(() => roundsFor(rounds, view), [rounds, view]);

  const columns = useMemo(() => {
    const cell = (id: ColumnId, round: Round) => {
      const v = round.values;
      switch (id) {
        case "bloodPressure":
          return v.systolic && v.diastolic ? `${v.systolic}/${v.diastolic}` : "";
        case "consciousness":
          return v.consciousness ? choiceLabel(tv, v.consciousness) : "";
        case "oxygenSupport":
          return v.oxygenSupport ? choiceLabel(tv, v.oxygenSupport) : "";
        case "intakeTotal":
          return String(roundTotal(v, "intake") ?? "");
        case "outputTotal":
          return String(roundTotal(v, "output") ?? "");
        case "shift":
          return t(`shifts.${shiftOf(round.recordedAt)}`);
        case "by":
          return round.takenBy?.name ?? "";
        case "complaints":
        case "remarks":
          return v[id];
        default:
          return v[id];
      }
    };
    const label = (id: ColumnId): string => {
      if (id === "bloodPressure") return tf("bloodPressure");
      if (id === "intakeTotal") return t("totalIntake");
      if (id === "outputTotal") return t("totalOutput");
      if (id === "shift") return t("shift");
      if (id === "by") return t("by");
      return tf(id);
    };
    const unit = (id: ColumnId): string => {
      if (id === "bloodPressure") return "mm Hg";
      if (id === "intakeTotal" || id === "outputTotal") return "ml";
      return ROUND_FIELDS.some((field) => field.name === id) ? unitOf(id as RoundFieldName) : "";
    };
    const wide = (id: ColumnId) => id === "complaints" || id === "remarks";

    return helper.columns([
      helper.accessor("recordedAt", {
        header: t("time"),
        cell: (info) => <span className="whitespace-nowrap tabular-nums">{clock.dateTime(info.getValue())}</span>,
        enableSorting: false,
        meta: { label: t("time"), card: "title" },
      }),
      ...VIEWS[view].map((id) =>
        helper.accessor((round) => cell(id, round), {
          id,
          header: () => (
            <span className="whitespace-nowrap">
              {label(id)} {unit(id) ? <span className="font-normal text-muted-foreground">{unit(id)}</span> : null}
            </span>
          ),
          cell: (info) => {
            const value = info.getValue();
            if (value === "") return dash;
            if (id === "painScore") return <Badge variant="secondary">{`${value} · ${t(`pain.${value}` as "pain.0")}`}</Badge>;
            return wide(id) ? <span className="block max-w-80 whitespace-pre-wrap">{value}</span> : <span className="whitespace-nowrap tabular-nums">{value}</span>;
          },
          enableSorting: false,
          meta: { label: unit(id) ? `${label(id)} (${unit(id)})` : label(id) },
        }),
      ),
      ...[
            helper.display({
              id: "actions",
              header: () => <span className="sr-only">{t("actions")}</span>,
              cell: (info) => <RoundActions viewBase={viewBase} day={day} round={info.row.original} editHref={editHref?.(info.row.original.id)} />,
              enableSorting: false,
              meta: { label: t("actions"), card: "footer" },
            }),
          ],
    ]);
  }, [t, tf, tv, clock, view, viewBase, day, editHref]);

  const table = useDataTable({ columns, data: rows, getRowId });
  return (
    <DataTable
      table={table}
      label={t(`views.${view}`)}
      grid
      layoutKey={`stay-${view}-layout`}
      emptyState={<p className="p-8 text-center text-sm text-muted-foreground">{t("emptyDay")}</p>}
      toolbar={<DataTableToolbar table={table} search={false} />}
    />
  );
}
