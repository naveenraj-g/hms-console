"use client";

import { useTranslations } from "next-intl";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { kindOf, type Finding, type HabitValues, type ObservationKind, type VitalValues } from "../../entities/chart";
import type { Observation } from "../../entities/fhir";
import { FindingsSection } from "./findings-section";
import { HabitsSection } from "./habits-section";
import { VitalsSection } from "./vitals-section";

const PARTS = [
  { value: "findings", kind: "exam" },
  { value: "vitals", kind: "vital-signs" },
  { value: "habits", kind: "social-history" },
] as const satisfies { value: string; kind: ObservationKind }[];

/** Everything the doctor observes (FHIR Observations): what is found on examination, what is measured, and habits. */
export function ObservationsSection({
  observations,
  readOnly,
  onFindings,
  onVitals,
  onHabits,
  onMistake,
}: {
  observations: Observation[];
  readOnly: boolean;
  onFindings: (findings: Finding[]) => void;
  onVitals: (values: VitalValues) => void;
  onHabits: (values: HabitValues) => void;
  onMistake: (id: string) => void;
}) {
  const t = useTranslations("practitioner.chart");
  const of = (kind: ObservationKind) => observations.filter((item) => kindOf(item) === kind);
  const common = { readOnly, onMistake };

  return (
    <Tabs defaultValue="findings">
      <TabsList variant="line" className="max-w-full flex-wrap">
        {PARTS.map(({ value, kind }) => {
          const count = of(kind).filter((item) => item.status === "final").length;
          return (
            <TabsTrigger key={value} value={value}>
              {t(`${value}.title`)}
              {count ? <span className="text-xs text-muted-foreground">{count}</span> : null}
            </TabsTrigger>
          );
        })}
      </TabsList>
      {/* Kept mounted, like the chart's own tabs: half-filled fields survive. */}
      <TabsContent value="findings" keepMounted className="pt-3">
        <FindingsSection observations={of("exam")} onRecord={onFindings} {...common} />
      </TabsContent>
      <TabsContent value="vitals" keepMounted className="pt-3">
        <VitalsSection observations={of("vital-signs")} onRecord={onVitals} {...common} />
      </TabsContent>
      <TabsContent value="habits" keepMounted className="pt-3">
        <HabitsSection observations={of("social-history")} onRecord={onHabits} {...common} />
      </TabsContent>
    </Tabs>
  );
}
