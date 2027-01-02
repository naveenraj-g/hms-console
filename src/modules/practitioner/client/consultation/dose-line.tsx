"use client";

import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useDateTime } from "@/modules/shared/client/datetime/use-date-time";
import { isScheduled, slotState, type MarChart, type SlotState } from "@/modules/shared/entities/mar";

const STATE_STYLE: Record<SlotState, string> = {
  given: "border-transparent bg-primary/10 text-primary",
  "not-given": "border-destructive/40 bg-destructive/10 text-destructive",
  due: "bg-card text-muted-foreground",
  overdue: "border-amber-500/60 bg-amber-500/10 text-amber-700 dark:text-amber-300",
};

/**
 * Under a stay medicine: what the pharmacy did about it, today's doses (due, given, not given, overdue) and when it was last given
 * and by whom. Read only, from the nurses' records. Nothing is drawn for a medicine the chart does not list (for example a stopped
 * one with no dose today).
 */
export function DoseLine({ chart, itemKey }: { chart: MarChart; itemKey: string }) {
  const t = useTranslations("practitioner.consultation.doses");
  const clock = useDateTime();
  const found = chart.orders.find((item) => item.order.key === itemKey);
  if (!found) return null;
  const { order, slots } = found;
  const dispense = chart.dispenses[order.id];
  const records = chart.records.filter((record) => record.requestId === order.id);
  const last = chart.last[order.id];
  const active = order.status === "active";

  return (
    <div className="mt-1.5 flex flex-col gap-1.5 border-t pt-2 text-sm">
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge variant={dispense?.status === "completed" ? "secondary" : "outline"} className={cn(dispense?.status !== "completed" && "border-amber-500/60 text-amber-700 dark:text-amber-300")} title={dispense?.reason || undefined}>
          {t(`pharmacy.${dispense?.status ?? "none"}`)}
        </Badge>
        {last ? <span className="text-muted-foreground">{[t("last", { when: clock.dateTime(last.at) }), last.by?.name ? t("by", { name: last.by.name }) : ""].filter(Boolean).join(" ")}</span> : active ? <span className="text-muted-foreground">{t("neverGiven")}</span> : null}
      </div>
      {active && isScheduled(order) ? (
        slots.length === 0 ? (
          <p className="text-muted-foreground">{t("noDoseToday")}</p>
        ) : (
          <ul className="flex flex-wrap gap-1.5" aria-label={t("today")}>
            {slots.map((slot) => {
              const record = records.find((item) => item.slot === slot.key);
              const state = slotState(slot, record, chart.now);
              const name = slot.part ? t(`parts.${slot.part}`) : clock.custom(slot.due, "h:mm a");
              return (
                <li key={slot.key} className={cn("rounded-md border px-2 py-1 text-xs", STATE_STYLE[state])} title={record?.reason || undefined}>
                  <span className="font-medium">{name}</span> · {t(`state.${state}`)}
                  {record ? ` ${clock.time(record.at)}` : ""}
                  {record?.by?.name ? ` · ${record.by.name}` : ""}
                  {record?.outcome === "not-given" && record.reason ? ` · ${record.reason}` : ""}
                </li>
              );
            })}
          </ul>
        )
      ) : null}
      {records.some((record) => record.slot === "") ? (
        <ul className="flex flex-wrap gap-1.5" aria-label={t("outsideSchedule")}>
          {records
            .filter((record) => record.slot === "")
            .map((record) => (
              <li key={record.id} className={cn("rounded-md border px-2 py-1 text-xs", STATE_STYLE[record.outcome])} title={record.reason || undefined}>
                <span className="font-medium">{t("outsideSchedule")}</span> · {t(`state.${record.outcome}`)} {clock.time(record.at)}
                {record.by?.name ? ` · ${record.by.name}` : ""}
                {record.outcome === "not-given" && record.reason ? ` · ${record.reason}` : ""}
                {record.rate ? ` · ${record.rate}` : ""}
              </li>
            ))}
        </ul>
      ) : null}
    </div>
  );
}
