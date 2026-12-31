"use client";

import { ArrowLeftIcon, ChevronLeftIcon, ChevronRightIcon, PlusIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { parseAsString, parseAsStringLiteral, useQueryState } from "nuqs";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { useDateTime } from "@/modules/shared/client/datetime/use-date-time";
import { humanizeCode } from "@/modules/shared/entities/humanize";
import { nursePaths } from "../entities/paths";
import { addChartDays, chartDayOf, chartDayWindow, currentChartDay, shiftTotals, type StayChart, type StayHeader } from "../entities/stay-chart";
import { StayDayPicker } from "./stay-day-picker";
import { RoundsTable, roundsFor } from "./stay-tables";
import { StayMedicines, type MarActions } from "./stay-medicines";
import { StayShiftReport } from "./stay-shift-report";
import { StayTprChart } from "./stay-tpr-chart";

const TABS = ["vitals", "bedside", "notes", "intake", "shift", "medicines"] as const;

/** One patient's chart day: who it is, a day picker, and the paper's charts as tabs (all drawn from the same rounds). */
export function StayWorkspace({ stay, chart, marActions }: { stay: StayHeader; chart: StayChart; marActions: MarActions }) {
  const t = useTranslations("nurse.stay");
  const clock = useDateTime();
  const [tab, setTab] = useQueryState("tab", parseAsStringLiteral(TABS).withDefault("vitals"));
  // The server reads the day from the address, so changing it renders the page again.
  const [, setDay] = useQueryState("day", parseAsString.withOptions({ shallow: false }));
  const today = currentChartDay();
  // Nothing can be charted before the patient was admitted, so the first day is the one the admission falls in.
  const first = stay.since ? chartDayOf(stay.since) : today;
  const { day, rounds, locked } = chart;
  const window = chartDayWindow(day);
  const totals = shiftTotals(rounds);
  const where = { day, tab };

  const facts = [stay.patient.identifier, stay.patient.gender ? humanizeCode(stay.patient.gender) : "", stay.patient.age ? t("age", { age: stay.patient.age }) : ""].filter(Boolean);

  return (
    <div className="flex flex-col gap-4">
      <Link href={nursePaths.stays} className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "-ms-2 w-fit")}>
        <ArrowLeftIcon aria-hidden="true" />
        {t("back")}
      </Link>

      <header className="flex flex-wrap items-center gap-x-5 gap-y-1 rounded-xl border bg-card px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <h1 className="text-lg font-semibold">{stay.patient.name}</h1>
          {facts.length > 0 ? <span className="text-sm text-muted-foreground">{facts.join(", ")}</span> : null}
          <Badge variant="secondary">{humanizeCode(stay.status)}</Badge>
        </div>
        <dl className="flex flex-wrap items-baseline gap-x-5 gap-y-0.5 text-sm">
          {[
            [t("header.place"), stay.place],
            [t("header.since"), stay.since ? clock.shortDateTime(stay.since) : ""],
            [t("header.doctor"), stay.doctor],
            [t("header.weight"), chart.weight ? `${chart.weight} kg` : ""],
            [t("header.reason"), stay.reason],
          ]
            // The reason is left out when there is none; the others show a dash so the header does not change shape.
            .filter(([label, value]) => value || label !== t("header.reason"))
            .map(([label, value]) => (
              <div key={label} className="flex items-baseline gap-1.5">
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className="font-medium">{value || "-"}</dd>
              </div>
            ))}
        </dl>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <Button variant="outline" size="icon" aria-label={t("previousDay")} disabled={day <= first} onClick={() => void setDay(addChartDays(day, -1))}>
            <ChevronLeftIcon aria-hidden="true" />
          </Button>
          <StayDayPicker day={day} min={first} max={today} label={t("pickDay")} onPick={(picked) => void setDay(picked === today ? null : picked)}>
            <span className="flex flex-col items-center leading-tight">
              <span className="text-sm font-medium">{clock.longDate(window.from)}</span>
              <span className="text-xs text-muted-foreground">{t("dayRange", { from: clock.time(window.from), to: clock.time(window.to) })}</span>
            </span>
          </StayDayPicker>
          <Button variant="outline" size="icon" aria-label={t("nextDay")} disabled={day >= today} onClick={() => void setDay(addChartDays(day, 1))}>
            <ChevronRightIcon aria-hidden="true" />
          </Button>
          {day === today ? null : (
            <Button variant="ghost" size="sm" onClick={() => void setDay(null)}>
              {t("today")}
            </Button>
          )}
        </div>
        {locked ? (
          <p className="text-sm text-muted-foreground">{t("locked")}</p>
        ) : (
          <Link href={nursePaths.addRound(stay.id, where)} className={cn(buttonVariants())}>
            <PlusIcon aria-hidden="true" />
            {t("addRound")}
          </Link>
        )}
      </div>

      <Tabs value={tab} onValueChange={(value) => void setTab(value as (typeof TABS)[number])}>
        <TabsList>
          <TabsTrigger value="vitals">{t("views.vitals")}</TabsTrigger>
          <TabsTrigger value="bedside">{t("views.bedside")}</TabsTrigger>
          <TabsTrigger value="notes">{t("views.notes")}</TabsTrigger>
          <TabsTrigger value="intake">{t("views.intake")}</TabsTrigger>
          <TabsTrigger value="shift">{t("views.shift")}</TabsTrigger>
          <TabsTrigger value="medicines">{t("views.medicines")}</TabsTrigger>
        </TabsList>

        <TabsContent value="vitals" className="flex flex-col gap-4 pt-2">
          <StayTprChart rounds={roundsFor(rounds, "vitals")} day={day} />
          <RoundsTable rounds={rounds} view="vitals" stayId={stay.id} day={day} locked={locked} />
        </TabsContent>
        <TabsContent value="bedside" className="pt-2">
          <RoundsTable rounds={rounds} view="bedside" stayId={stay.id} day={day} locked={locked} />
        </TabsContent>
        <TabsContent value="notes" className="pt-2">
          <RoundsTable rounds={rounds} view="notes" stayId={stay.id} day={day} locked={locked} />
        </TabsContent>
        <TabsContent value="intake" className="flex flex-col gap-4 pt-2">
          <div className="grid gap-3 sm:grid-cols-4">
            {[...totals.map((item) => ({ key: item.shift, label: t(`shifts.${item.shift}`), intake: item.intake, output: item.output })), { key: "day", label: t("wholeDay"), intake: totals.reduce((sum, item) => sum + item.intake, 0), output: totals.reduce((sum, item) => sum + item.output, 0) }].map((item) => (
              <section key={item.key} className={cn("flex flex-col gap-1 rounded-xl border bg-card p-3", item.key === "day" && "border-primary/40")}>
                <h3 className="text-sm font-medium">{item.label}</h3>
                <p className="text-xs text-muted-foreground">
                  {t("totalIntake")}: <span className="tabular-nums text-foreground">{item.intake} ml</span>
                </p>
                <p className="text-xs text-muted-foreground">
                  {t("totalOutput")}: <span className="tabular-nums text-foreground">{item.output} ml</span>
                </p>
                <p className="text-xs text-muted-foreground">
                  {t("balance")}: <span className="tabular-nums text-foreground">{item.intake - item.output} ml</span>
                </p>
              </section>
            ))}
          </div>
          <RoundsTable rounds={rounds} view="intake" stayId={stay.id} day={day} locked={locked} />
        </TabsContent>
        <TabsContent value="shift" className="pt-2">
          <StayShiftReport rounds={rounds} stayId={stay.id} day={day} locked={locked} />
        </TabsContent>
        <TabsContent value="medicines" className="pt-2">
          {/* Mounted only while its tab is open: its doses are read from their own route when it is shown. */}
          {tab === "medicines" ? <StayMedicines stayId={stay.id} day={day} locked={locked} actions={marActions} /> : null}
        </TabsContent>
      </Tabs>
    </div>
  );
}
