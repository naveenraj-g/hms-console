"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAction } from "next-safe-action/hooks";
import { useWatch } from "react-hook-form";
import { CheckIcon, ClockIcon, PlusIcon, XIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { NativeSelectOption } from "@/components/ui/native-select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import { useDateTime } from "@/modules/shared/client/datetime/use-date-time";
import { FormDateTime, FormInput, FormSelect, FormServerError, FormTextarea, useActionForm } from "@/modules/shared/client/forms";
import { nurseKeys } from "@/modules/shared/client/query/keys";
import type { ActionError } from "@/modules/shared/entities";
import { addChartDays } from "../entities/stay-chart";
import { NOT_GIVEN_REASONS, RecordDoseSchema, isScheduled, reasonKeyOf, slotState, slotsOf, type MarChart, type MarDispense, type MarOrder, type MarRecord, type MarSlot, type SlotState } from "../entities/mar";
import type { recordDoseAction, withdrawDoseAction } from "../server/actions/mar";

export interface MarActions {
  record: typeof recordDoseAction;
  withdraw: typeof withdrawDoseAction;
}

async function fetchMar(stayId: string, day: string, signal: AbortSignal): Promise<MarChart> {
  const response = await fetch(`/api/nurse/stays/${encodeURIComponent(stayId)}/medicines?day=${encodeURIComponent(day)}`, { signal });
  if (!response.ok) throw (await response.json().catch(() => ({ code: "NETWORK" }))) as ActionError;
  return response.json();
}

/** What the nurse opened: one medicine and one of its due doses, or (no `slot`) a dose outside the schedule. */
interface Target {
  order: MarOrder;
  dispense: MarDispense | null;
  slot: MarSlot | null;
  record: MarRecord | null;
}

const STATE_STYLE: Record<SlotState, string> = {
  given: "border-transparent bg-primary/10 text-primary",
  "not-given": "border-destructive/40 bg-destructive/10 text-destructive",
  due: "bg-card text-muted-foreground hover:bg-muted",
  overdue: "border-amber-500/60 bg-amber-500/10 text-amber-700 hover:bg-amber-500/20 dark:text-amber-300",
};

/**
 * The nurse's medication chart for one chart day: one row per medicine the doctor ordered, one column per time a dose is due,
 * each cell Due, Overdue, Given or Not given (tap it to record or look at it). Medicines with no schedule or "only when needed"
 * are listed below, with a button to record a dose when it is given. Read from its own route, so recording a dose does not
 * reload the page.
 */
export function StayMedicines({ stayId, day, locked, actions }: { stayId: string; day: string; locked: boolean; actions: MarActions }) {
  const t = useTranslations("nurse.mar");
  const clock = useDateTime();
  const [target, setTarget] = useState<Target | null>(null);
  const query = useQuery<MarChart, ActionError>({
    queryKey: nurseKeys.medicines(stayId, day),
    queryFn: ({ signal }) => fetchMar(stayId, day, signal),
    // A dose just recorded must show at once, and a new order from the doctor should appear: always read again when shown.
    staleTime: 0,
  });

  if (query.isPending) return <Skeleton className="h-64 w-full" aria-busy="true" aria-label={t("loading")} />;
  if (query.isError) return <FormServerError error={query.error} />;
  const chart = query.data;

  // A medicine with fixed times stays in the grid on a day it has no dose (its next one may be tomorrow); only the ones with no fixed times are listed below.
  const scheduled = chart.orders.filter((item) => isScheduled(item.order));
  const unscheduled = chart.orders.filter((item) => !isScheduled(item.order) && item.order.status === "active");
  const columns = [...new Map(scheduled.flatMap((item) => item.slots).map((slot) => [slot.key, slot])).values()].sort((a, b) => a.key.localeCompare(b.key));
  const recordOf = (requestId: string, key: string) => chart.records.find((record) => record.requestId === requestId && record.slot === key) ?? null;
  const overdue = scheduled.reduce((count, item) => count + item.slots.filter((slot) => slotState(slot, recordOf(item.order.id, slot.key) ?? undefined, chart.now) === "overdue").length, 0);
  const adHoc = chart.records.filter((record) => record.slot === "");
  /** A medicine the pharmacy has not handed over cannot be recorded (and shows nothing to record), unless something was already recorded for it. */
  const waiting = (requestId: string) => chart.dispenses[requestId]?.status !== "completed" && !chart.records.some((record) => record.requestId === requestId);
  const nameOf = (requestId: string) => chart.orders.find((item) => item.order.id === requestId)?.order.name ?? "";

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">{locked ? t("locked") : t("intro")}</p>
        {overdue > 0 ? <Badge variant="outline" className="border-amber-500/60 text-amber-700 dark:text-amber-300">{t("overdueCount", { count: overdue })}</Badge> : null}
      </div>

      {chart.orders.length === 0 ? <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">{t("empty")}</p> : null}

      {scheduled.length > 0 ? (
        <section className="flex flex-col gap-2">
          <h3 className="text-sm font-medium">{t("scheduled")}</h3>
          <div className="overflow-x-auto rounded-xl border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="sticky start-0 min-w-56 bg-card">{t("medicine")}</TableHead>
                  {columns.map((slot) => (
                    <TableHead key={slot.key} className="min-w-28 text-center">
                      <span className="block tabular-nums">{slot.part ? t(`parts.${slot.part}`) : clock.custom(slot.due, "h:mm a")}</span>
                      <span className="block text-xs font-normal text-muted-foreground">{clock.custom(slot.due, "d MMM")}</span>
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {scheduled.map(({ order, slots }) => (
                  <TableRow key={order.id}>
                    <TableCell className="sticky start-0 bg-card align-top whitespace-normal">
                      <OrderLabel order={order} dispense={chart.dispenses[order.id] ?? null} />
                    </TableCell>
                    {waiting(order.id) || slots.length === 0 ? (
                      <TableCell colSpan={Math.max(1, columns.length)} className="text-sm text-muted-foreground">
                        {waiting(order.id) ? t("dispense.waiting") : <NoDoseToday order={order} day={day} />}
                      </TableCell>
                    ) : null}
                    {waiting(order.id) || slots.length === 0 ? null : columns.map((column) => {
                      const slot = slots.find((item) => item.key === column.key);
                      if (!slot) return <TableCell key={column.key} className="text-center text-muted-foreground">-</TableCell>;
                      const record = recordOf(order.id, slot.key);
                      const state = slotState(slot, record ?? undefined, chart.now);
                      return (
                        <TableCell key={column.key} className="text-center">
                          <button
                            type="button"
                            disabled={locked && record === null}
                            onClick={() => setTarget({ order, dispense: chart.dispenses[order.id] ?? null, slot, record })}
                            className={cn("inline-flex min-h-9 w-full min-w-24 flex-col items-center justify-center rounded-lg border px-2 py-1 text-xs font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50", STATE_STYLE[state])}
                          >
                            <span className="flex items-center gap-1">
                              {state === "given" ? <CheckIcon className="size-3.5" aria-hidden="true" /> : state === "not-given" ? <XIcon className="size-3.5" aria-hidden="true" /> : <ClockIcon className="size-3.5" aria-hidden="true" />}
                              {t(`state.${state}`)}
                            </span>
                            {record ? <span className="font-normal tabular-nums">{clock.time(record.at)}</span> : null}
                          </button>
                        </TableCell>
                      );
                    })}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </section>
      ) : null}

      {unscheduled.length > 0 ? (
        <section className="flex flex-col gap-2">
          <div className="flex flex-col gap-0.5">
            <h3 className="text-sm font-medium">{t("unscheduled")}</h3>
            <p className="text-xs text-muted-foreground">{t("unscheduledHint")}</p>
          </div>
          <ul className="flex flex-col divide-y rounded-xl border bg-card">
            {unscheduled.map(({ order }) => {
              const given = adHoc.filter((record) => record.requestId === order.id);
              return (
                <li key={order.id} className="flex flex-wrap items-start justify-between gap-3 p-3">
                  <div className="flex min-w-56 flex-1 flex-col gap-1">
                    <OrderLabel order={order} dispense={chart.dispenses[order.id] ?? null} />
                    {given.length > 0 ? (
                      <ul className="mt-1 flex flex-wrap gap-1.5">
                        {given.map((record) => (
                          <li key={record.id}>
                            <button
                              type="button"
                              onClick={() => setTarget({ order, dispense: chart.dispenses[order.id] ?? null, slot: null, record })}
                              className={cn("inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring", STATE_STYLE[record.outcome])}
                            >
                              {record.outcome === "given" ? <CheckIcon className="size-3" aria-hidden="true" /> : <XIcon className="size-3" aria-hidden="true" />}
                              <span className="tabular-nums">{clock.time(record.at)}</span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </div>
                  {waiting(order.id) ? (
                    <p className="max-w-64 text-xs text-muted-foreground">{t("dispense.waiting")}</p>
                  ) : locked ? null : (
                    <Button size="sm" variant="outline" onClick={() => setTarget({ order, dispense: chart.dispenses[order.id] ?? null, slot: null, record: null })}>
                      <PlusIcon aria-hidden="true" />
                      {t("recordDose")}
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      {/* A recorded dose of a medicine that is no longer listed (stopped) still shows, so nothing recorded is hidden. */}
      {adHoc.filter((record) => !unscheduled.some((item) => item.order.id === record.requestId)).length > 0 ? (
        <p className="text-xs text-muted-foreground">
          {adHoc
            .filter((record) => !unscheduled.some((item) => item.order.id === record.requestId))
            .map((record) => `${nameOf(record.requestId)} ${clock.time(record.at)}`)
            .join(", ")}
        </p>
      ) : null}

      <Dialog open={target !== null} onOpenChange={(open) => !open && setTarget(null)}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg">
          {target ? <DoseDialogBody key={`${target.order.id}/${target.slot?.key ?? "x"}/${target.record?.id ?? "new"}`} stayId={stayId} day={day} target={target} locked={locked} actions={actions} onDone={() => setTarget(null)} /> : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}

/** The pharmacy's answer for a medicine: handed over (green), or why the nurse cannot count on it being on the ward yet. */
function DispenseBadge({ dispense }: { dispense: MarDispense | null }) {
  const t = useTranslations("nurse.mar.dispense");
  const status = dispense?.status ?? "none";
  return (
    <Badge variant={status === "completed" ? "secondary" : "outline"} className={cn(status !== "completed" && "border-amber-500/60 text-amber-700 dark:text-amber-300")} title={dispense?.reason || undefined}>
      {t(status)}
    </Badge>
  );
}

/** Why the row is empty, and when the next dose is (a medicine ordered for the morning, started in the afternoon, has none until tomorrow). */
function NoDoseToday({ order, day }: { order: MarOrder; day: string }) {
  const t = useTranslations("nurse.mar");
  const clock = useDateTime();
  let next: { slot: MarSlot } | null = null;
  // Looks ahead as far as a monthly medicine needs.
  for (let ahead = 1; ahead <= 35 && !next; ahead++) {
    const slot = slotsOf(order, addChartDays(day, ahead))[0];
    if (slot) next = { slot };
  }
  const when = next ? (next.slot.part ? `${t(`parts.${next.slot.part}`)}, ${clock.custom(next.slot.due, "d MMM")}` : clock.dateTime(next.slot.due)) : "";
  return (
    <span className="flex flex-col gap-0.5">
      <span>{t("noDoseToday")}</span>
      {next ? <span className="text-xs">{t("nextDose", { when })}</span> : null}
    </span>
  );
}

function OrderLabel({ order, dispense }: { order: MarOrder; dispense: MarDispense | null }) {
  const t = useTranslations("nurse.mar");
  const detail = [order.dose, order.route].filter(Boolean).join(", ");
  return (
    <span className="flex flex-col gap-0.5">
      <span className="flex flex-wrap items-center gap-1.5 font-medium">
        {order.name}
        {order.status !== "active" ? <Badge variant="secondary">{t("stopped")}</Badge> : null}
        {order.asNeeded ? <Badge variant="outline">{t("asNeeded")}</Badge> : null}
        <DispenseBadge dispense={dispense} />
      </span>
      {detail ? <span className="text-xs text-muted-foreground">{detail}</span> : null}
      {order.directions ? <span className="text-xs text-muted-foreground">{order.directions}</span> : null}
      {order.instruction ? <span className="text-xs italic text-muted-foreground">{order.instruction}</span> : null}
    </span>
  );
}

/** One dose: what was recorded (and a way to withdraw it), or the form to record it. */
function DoseDialogBody({ stayId, day, target, locked, actions, onDone }: { stayId: string; day: string; target: Target; locked: boolean; actions: MarActions; onDone: () => void }) {
  const t = useTranslations("nurse.mar");
  const clock = useDateTime();
  const queryClient = useQueryClient();
  const { order, slot, record } = target;
  const refresh = () => queryClient.invalidateQueries({ queryKey: nurseKeys.medicines(stayId, day) });

  const withdraw = useAction(actions.withdraw, {
    onSuccess: () => {
      toast.add({ type: "success", title: t("dialog.withdrawn") });
      void refresh();
      onDone();
    },
  });

  const title = (
    <DialogHeader>
      <DialogTitle>{order.name}</DialogTitle>
      <DialogDescription>{[[order.dose, order.route].filter(Boolean).join(", "), slot ? (slot.part ? t("dialog.duePart", { part: t(`parts.${slot.part}`).toLowerCase(), date: clock.custom(slot.due, "d MMM") }) : t("dialog.dueAt", { time: clock.dateTime(slot.due) })) : t("dialog.outsideSchedule")].filter(Boolean).join(" · ")}</DialogDescription>
    </DialogHeader>
  );

  if (record) {
    const reasonKey = reasonKeyOf(record.reason);
    return (
      <>
        {title}
        <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
          {[
            [t("dialog.outcome"), t(record.outcome === "given" ? "state.given" : "state.not-given")],
            [t("dialog.givenAt"), clock.dateTime(record.at)],
            [t("dialog.by"), record.by?.name || "-"],
            ...(record.reason ? [[t("dialog.reason"), reasonKey ? t(`reasons.${reasonKey}`) : record.reason]] : []),
            ...(record.rate ? [[t("dialog.rate"), record.rate]] : []),
            ...(record.remark ? [[t("dialog.remark"), record.remark]] : []),
          ].map(([label, value]) => (
            <div key={label} className="flex flex-col">
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd className="font-medium">{value}</dd>
            </div>
          ))}
        </dl>
        {record.references.length > 0 ? (
          <div className="flex flex-col gap-1">
            <span className="text-xs text-muted-foreground">{t("dialog.linked")}</span>
            <span className="flex flex-col font-mono text-xs">
              {record.references.map((reference) => (
                <span key={reference}>{reference}</span>
              ))}
            </span>
          </div>
        ) : null}
        {withdraw.result.serverError ? <FormServerError error={withdraw.result.serverError as ActionError} /> : null}
        <DialogFooter>
          <Button variant="outline" onClick={onDone}>
            {t("dialog.close")}
          </Button>
          {locked ? null : (
            <Button variant="destructive" disabled={withdraw.isPending} onClick={() => withdraw.execute({ stayId, administrationId: record.id })}>
              {t("dialog.withdraw")}
            </Button>
          )}
        </DialogFooter>
      </>
    );
  }

  return (
    <>
      {title}
      <DoseForm stayId={stayId} order={order} slot={slot} action={actions.record} onSaved={() => { void refresh(); onDone(); }} onCancel={onDone} />
    </>
  );
}

function DoseForm({ stayId, order, slot, action, onSaved, onCancel }: { stayId: string; order: MarOrder; slot: MarSlot | null; action: typeof recordDoseAction; onSaved: () => void; onCancel: () => void }) {
  const t = useTranslations("nurse.mar");
  const { form, handleSubmitWithAction, serverError, isPending } = useActionForm(action, RecordDoseSchema, {
    defaultValues: { stayId, requestId: order.id, slot: slot?.key ?? "", outcome: "given", givenAt: "", reason: "", rate: "", remark: "" },
    onSuccess: () => {
      toast.add({ type: "success", title: t("dialog.saved") });
      onSaved();
    },
  });
  const { control } = form;
  // useWatch, not watch(): the React Compiler would keep the first answer and the reason box would never appear.
  const outcome = useWatch({ control, name: "outcome" });
  // The infusion rate is asked for fluids and anything given into a vein.
  const infusion = /intraven|\biv\b|infus|fluid/i.test(`${order.route} ${order.name}`);

  return (
    <form onSubmit={handleSubmitWithAction} noValidate className="flex flex-col gap-4" aria-busy={isPending}>
      <FormServerError error={serverError} />
      <input type="hidden" {...form.register("stayId")} />
      <input type="hidden" {...form.register("requestId")} />
      <input type="hidden" {...form.register("slot")} />
      <FormSelect control={control} name="outcome" label={t("dialog.outcome")}>
        <NativeSelectOption value="given">{t("state.given")}</NativeSelectOption>
        <NativeSelectOption value="not-given">{t("state.not-given")}</NativeSelectOption>
      </FormSelect>
      <FormDateTime control={control} name="givenAt" label={t("dialog.givenAt")} description={t("dialog.givenAtHint")} />
      {outcome === "not-given" ? (
        <FormSelect control={control} name="reason" label={t("dialog.reason")}>
          <NativeSelectOption value="">{t("dialog.chooseReason")}</NativeSelectOption>
          {NOT_GIVEN_REASONS.map((reason) => (
            <NativeSelectOption key={reason} value={reason}>
              {t(`reasons.${reason}`)}
            </NativeSelectOption>
          ))}
        </FormSelect>
      ) : infusion ? (
        <FormInput control={control} name="rate" type="text" label={t("dialog.rate")} {...{ inputMode: "decimal" as const }} />
      ) : null}
      <FormTextarea control={control} name="remark" label={t("dialog.remark")} rows={2} />
      <DialogFooter>
        <Button type="button" variant="ghost" onClick={onCancel}>
          {t("dialog.cancel")}
        </Button>
        <Button type="submit" disabled={isPending}>
          {isPending ? t("dialog.saving") : t("dialog.save")}
        </Button>
      </DialogFooter>
    </form>
  );
}
