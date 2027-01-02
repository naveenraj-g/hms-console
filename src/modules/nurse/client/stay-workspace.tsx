"use client";

import { useMemo } from "react";
import { ArrowLeftIcon, PlusIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { parseAsString, parseAsStringLiteral, useQueryState } from "nuqs";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { useDateTime } from "@/modules/shared/client/datetime/use-date-time";
import { IntakeTotals, RoundsTable, StayDayPager, StayShiftReport, StayTprChart, roundsFor } from "@/modules/shared/client/stay-chart";
import { humanizeCode } from "@/modules/shared/entities/humanize";
import { nursePaths } from "../entities/paths";
import { chartDayOf, currentChartDay, type StayChart, type StayHeader } from "../entities/stay-chart";
import { StayMedicines, type MarActions } from "./stay-medicines";

const TABS = ["vitals", "bedside", "notes", "intake", "shift", "medicines"] as const;

/** One patient's chart day: who it is, a day picker, and the paper's charts as tabs (all drawn from the same rounds). */
export function StayWorkspace({ stay, chart, marActions }: { stay: StayHeader; chart: StayChart; marActions: MarActions }) {
  const t = useTranslations("nurse.stay");
  const tc = useTranslations("stayChart");
  const clock = useDateTime();
  const [tab, setTab] = useQueryState("tab", parseAsStringLiteral(TABS).withDefault("vitals"));
  // The server reads the day from the address, so changing it renders the page again.
  const [, setDay] = useQueryState("day", parseAsString.withOptions({ shallow: false }));
  const today = currentChartDay();
  // Nothing can be charted before the patient was admitted, so the first day is the one the admission falls in.
  const first = stay.since ? chartDayOf(stay.since) : today;
  const { day, rounds, locked } = chart;
  const where = { day, tab };

  // Where a round's details come from, and where its "Change" link goes (none once the stay is over). Kept between renders so the tables are not rebuilt.
  const viewBase = `/api/nurse/stays/${encodeURIComponent(stay.id)}/rounds`;
  const edits = useMemo(() => {
    if (locked) return { vitals: undefined, bedside: undefined, notes: undefined, intake: undefined, shift: undefined };
    const table = (view: "vitals" | "bedside" | "notes" | "intake") => (roundId: string) => nursePaths.editRound(stay.id, roundId, { day, tab: view });
    return {
      vitals: table("vitals"),
      bedside: table("bedside"),
      notes: table("notes"),
      intake: table("intake"),
      shift: (roundId: string) => nursePaths.editRound(stay.id, roundId, { day, tab: "shift", mode: "shift" }),
    };
  }, [locked, stay.id, day]);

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
        <StayDayPager day={day} first={first} onChange={(next) => void setDay(next)} />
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
          <TabsTrigger value="vitals">{tc("views.vitals")}</TabsTrigger>
          <TabsTrigger value="bedside">{tc("views.bedside")}</TabsTrigger>
          <TabsTrigger value="notes">{tc("views.notes")}</TabsTrigger>
          <TabsTrigger value="intake">{tc("views.intake")}</TabsTrigger>
          <TabsTrigger value="shift">{tc("views.shift")}</TabsTrigger>
          <TabsTrigger value="medicines">{t("views.medicines")}</TabsTrigger>
        </TabsList>

        <TabsContent value="vitals" className="flex flex-col gap-4 pt-2">
          <StayTprChart rounds={roundsFor(rounds, "vitals")} day={day} />
          <RoundsTable rounds={rounds} view="vitals" viewBase={viewBase} day={day} editHref={edits.vitals} />
        </TabsContent>
        <TabsContent value="bedside" className="pt-2">
          <RoundsTable rounds={rounds} view="bedside" viewBase={viewBase} day={day} editHref={edits.bedside} />
        </TabsContent>
        <TabsContent value="notes" className="pt-2">
          <RoundsTable rounds={rounds} view="notes" viewBase={viewBase} day={day} editHref={edits.notes} />
        </TabsContent>
        <TabsContent value="intake" className="flex flex-col gap-4 pt-2">
          <IntakeTotals rounds={rounds} />
          <RoundsTable rounds={rounds} view="intake" viewBase={viewBase} day={day} editHref={edits.intake} />
        </TabsContent>
        <TabsContent value="shift" className="pt-2">
          <StayShiftReport
            rounds={rounds}
            viewBase={viewBase}
            day={day}
            editHref={edits.shift}
            action={
              locked ? null : (
                <Link href={nursePaths.addRound(stay.id, { day, tab: "shift", mode: "shift" })} className={cn(buttonVariants())}>
                  <PlusIcon aria-hidden="true" />
                  {t("addShiftReport")}
                </Link>
              )
            }
          />
        </TabsContent>
        <TabsContent value="medicines" className="pt-2">
          {/* Mounted only while its tab is open: its doses are read from their own route when it is shown. */}
          {tab === "medicines" ? <StayMedicines stayId={stay.id} day={day} locked={locked} actions={marActions} /> : null}
        </TabsContent>
      </Tabs>
    </div>
  );
}
