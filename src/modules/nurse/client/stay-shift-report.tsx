"use client";

import { PlusIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { useDateTime } from "@/modules/shared/client/datetime/use-date-time";
import { nursePaths } from "../entities/paths";
import { RoundActions } from "./round-actions";
import { SHIFTS, shiftOf, shiftTotals, type Round } from "../entities/stay-chart";

/** The nurses' report chart: the chart day in its three shifts (7-1, 1-7, 7-7), each with what the nurse wrote and the shift's intake and output. */
export function StayShiftReport({ rounds, stayId, day, locked }: { rounds: Round[]; stayId: string; day: string; locked: boolean }) {
  const t = useTranslations("nurse.stay");
  const clock = useDateTime();
  const totals = shiftTotals(rounds);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">{t("shiftIntro")}</p>
        {locked ? null : (
          <Link href={nursePaths.addRound(stayId, { day, tab: "shift", mode: "shift" })} className={cn(buttonVariants())}>
            <PlusIcon aria-hidden="true" />
            {t("addShiftReport")}
          </Link>
        )}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        {SHIFTS.map((shift) => {
          const entries = rounds.filter((round) => shiftOf(round.recordedAt) === shift && round.values.shiftReport !== "");
          const total = totals.find((item) => item.shift === shift)!;
          return (
            <section key={shift} className="flex flex-col gap-3 rounded-xl border bg-card p-4">
              <header className="flex flex-col gap-0.5">
                <h3 className="font-medium">{t(`shifts.${shift}`)}</h3>
                <p className="text-xs text-muted-foreground">{t("shiftTotals", { intake: total.intake, output: total.output, rounds: total.rounds })}</p>
              </header>
              {entries.length === 0 ? (
                <p className="rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">{t("noShiftReport")}</p>
              ) : (
                <ul className="flex flex-col gap-3">
                  {entries.map((round) => (
                    <li key={round.id} className="flex flex-col gap-1 rounded-lg bg-muted/40 p-3">
                      <p className="whitespace-pre-wrap text-sm">{round.values.shiftReport}</p>
                      <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                        <span>{[clock.dateTime(round.recordedAt), round.takenBy?.name].filter(Boolean).join(" · ")}</span>
                        <RoundActions stayId={stayId} day={day} round={round} editHref={locked ? undefined : nursePaths.editRound(stayId, round.id, { day, tab: "shift", mode: "shift" })} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
