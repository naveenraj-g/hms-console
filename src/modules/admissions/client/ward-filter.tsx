"use client";

import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { WARD_KINDS, countBeds, type Ward, type WardKind } from "../entities/admission";

/** Which kind of ward to look at; each choice says how many beds are free in it. */
export function WardFilter({ wards, value, onChange }: { wards: Ward[]; value: WardKind | ""; onChange: (kind: WardKind | "") => void }) {
  const t = useTranslations("admissions.board");
  const free = (kind: WardKind | "") => countBeds(wards.filter((ward) => !kind || ward.kind === kind).flatMap((ward) => ward.rooms.flatMap((room) => room.beds))).free;

  return (
    <div role="group" aria-label={t("wardType")} className="flex flex-wrap gap-2">
      {(["", ...WARD_KINDS] as const).map((kind) => (
        <button
          key={kind || "all"}
          type="button"
          aria-pressed={value === kind}
          onClick={() => onChange(kind)}
          className={cn(
            "rounded-lg border px-3 py-1.5 text-sm font-medium outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
            value === kind ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-primary/50",
          )}
        >
          {kind ? t(`kind.${kind}`) : t("allWards")}
          <span className={cn("ms-2 text-xs font-normal", value === kind ? "text-primary-foreground/80" : "text-muted-foreground")}>{t("freeCount", { count: free(kind) })}</span>
        </button>
      ))}
    </div>
  );
}
