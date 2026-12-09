"use client";

import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { ResultObservation } from "../../entities/diagnostics/fhir";
import { flagOf } from "../../entities/diagnostics/order";

const range = (result: ResultObservation) => {
  const { low, high } = result.referenceRange?.[0] ?? {};
  if (low && high) return `${low.value} - ${high.value}`;
  return high ? `< ${high.value}` : low ? `> ${low.value}` : "";
};

/** Recorded values with their unit and reference range; what is out of range stands out. */
export function ResultTable({ results }: { results: ResultObservation[] }) {
  const t = useTranslations("diagnostics");

  const analyser = results.find((result) => result.device)?.device?.display;
  const remarks = results.flatMap((result) => result.note?.map((note) => note.text) ?? []);
  return (
    <>
      <ul className="divide-y rounded-lg border">
        {results.map((result) => {
          const flag = flagOf(result);
          const value = result.valueQuantity ? `${result.valueQuantity.value} ${result.valueQuantity.unit}` : result.valueString;
          return (
            <li key={result.id} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 px-3 py-1.5">
              <span className="min-w-36 flex-1 text-muted-foreground">{result.code.text}</span>
              <span className={cn("font-medium break-words whitespace-pre-wrap tabular-nums", flag && "text-destructive")}>{value}</span>
              {flag ? <Badge variant="destructive">{t(`flag.${flag}`)}</Badge> : null}
              <span className="w-24 text-end text-xs text-muted-foreground tabular-nums">{range(result)}</span>
            </li>
          );
        })}
      </ul>
      {analyser ? <p className="text-xs text-muted-foreground">{t("analyser", { name: analyser })}</p> : null}
      {remarks.map((remark) => (
        <p key={remark} className="text-xs text-muted-foreground whitespace-pre-wrap">
          {remark}
        </p>
      ))}
    </>
  );
}
