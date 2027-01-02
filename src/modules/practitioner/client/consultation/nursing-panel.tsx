"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FormServerError } from "@/modules/shared/client/forms";
import { IntakeTotals, RoundsTable, StayDayPager, StayShiftReport, StayTprChart, roundsFor } from "@/modules/shared/client/stay-chart";
import { chartDayOf, currentChartDay } from "@/modules/shared/entities/stay-chart";
import { useStayNursing } from "./use-stay-nursing";

const VIEWS = ["vitals", "bedside", "notes", "intake", "shift"] as const;
type View = (typeof VIEWS)[number];

/**
 * What the nurses recorded for an inpatient stay, read only: the same charts the nurse keeps (vitals with the TPR graphs, bedside,
 * nurses notes, intake and output, shift reports), one chart day at a time. `since` is when the stay began: no earlier day can be chosen.
 */
export function NursingPanel({ stayId, since }: { stayId: string; since: string }) {
  const t = useTranslations("practitioner.consultation.nursing");
  const tc = useTranslations("stayChart");
  const [today] = useState(() => currentChartDay());
  const [day, setDay] = useState(today);
  const [view, setView] = useState<View>("vitals");
  const first = since ? chartDayOf(since) : today;
  const query = useStayNursing(stayId, day);
  const viewBase = `/api/practitioner/stays/${encodeURIComponent(stayId)}/rounds`;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <StayDayPager day={day} first={first} onChange={(next) => setDay(next ?? today)} />
        <p className="text-sm text-muted-foreground">{t("intro")}</p>
      </div>
      {query.isPending ? <Skeleton className="h-64 w-full" aria-busy="true" aria-label={t("loading")} /> : null}
      {query.isError ? <FormServerError error={query.error} /> : null}
      {query.data ? (
        <Tabs value={view} onValueChange={(value) => setView(value as View)}>
          <TabsList>
            {VIEWS.map((name) => (
              <TabsTrigger key={name} value={name}>
                {tc(`views.${name}`)}
              </TabsTrigger>
            ))}
          </TabsList>
          <TabsContent value="vitals" className="flex flex-col gap-4 pt-2">
            <StayTprChart rounds={roundsFor(query.data.rounds, "vitals")} day={day} />
            <RoundsTable rounds={query.data.rounds} view="vitals" viewBase={viewBase} day={day} />
          </TabsContent>
          <TabsContent value="bedside" className="pt-2">
            <RoundsTable rounds={query.data.rounds} view="bedside" viewBase={viewBase} day={day} />
          </TabsContent>
          <TabsContent value="notes" className="pt-2">
            <RoundsTable rounds={query.data.rounds} view="notes" viewBase={viewBase} day={day} />
          </TabsContent>
          <TabsContent value="intake" className="flex flex-col gap-4 pt-2">
            <IntakeTotals rounds={query.data.rounds} />
            <RoundsTable rounds={query.data.rounds} view="intake" viewBase={viewBase} day={day} />
          </TabsContent>
          <TabsContent value="shift" className="pt-2">
            <StayShiftReport rounds={query.data.rounds} viewBase={viewBase} day={day} />
          </TabsContent>
        </Tabs>
      ) : null}
    </div>
  );
}
