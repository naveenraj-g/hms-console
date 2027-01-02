"use client";

import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { shiftTotals, type Round } from "@/modules/shared/entities/stay-chart";

/** Intake and output of each shift and of the whole chart day, and the balance (worked out here from the rounds). */
export function IntakeTotals({ rounds }: { rounds: Round[] }) {
  const t = useTranslations("stayChart");
  const totals = shiftTotals(rounds);
  const cards = [
    ...totals.map((item) => ({ key: item.shift, label: t(`shifts.${item.shift}`), intake: item.intake, output: item.output })),
    { key: "day", label: t("wholeDay"), intake: totals.reduce((sum, item) => sum + item.intake, 0), output: totals.reduce((sum, item) => sum + item.output, 0) },
  ];

  return (
    <div className="grid gap-3 sm:grid-cols-4">
      {cards.map((item) => (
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
  );
}
