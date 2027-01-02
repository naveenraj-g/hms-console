"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { useDateTime } from "@/modules/shared/client/datetime/use-date-time";
import { RoundActions } from "./round-actions";
import { SHIFTS, shiftOf, shiftTotals, type Round } from "@/modules/shared/entities/stay-chart";

/**
 * The nurses' report chart: the chart day in its three shifts (7-1, 1-7, 7-7), each with what the nurse wrote and the shift's intake
 * and output. `action` is the nurse's "Add shift report" button; `editHref` gives each entry its "Change" link.
 */
export function StayShiftReport({ rounds, viewBase, day, action, editHref }: { rounds: Round[]; viewBase: string; day: string; action?: ReactNode; editHref?: (roundId: string) => string }) {
  const t = useTranslations("stayChart");
  const clock = useDateTime();
  const totals = shiftTotals(rounds);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">{t("shiftIntro")}</p>
        {action}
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
                        <RoundActions viewBase={viewBase} day={day} round={round} editHref={editHref?.(round.id)} />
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
