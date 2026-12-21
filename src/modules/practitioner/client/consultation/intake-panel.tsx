"use client";

import { useTranslations } from "next-intl";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Lifestyle } from "@/modules/shared/entities/lifestyle";
import type { Vitals } from "@/modules/shared/entities/vitals";
import { LifestylePanel } from "./lifestyle-panel";
import { VitalsPanel } from "./vitals-panel";

/**
 * "Intake": what the nurse recorded before the doctor's note, read only, one small tab per kind (vitals, lifestyle).
 * Another kind of nursing record is another small tab here, not another main tab.
 */
export function IntakePanel({ appointmentId, vitals, lifestyle }: { appointmentId: string; vitals: Vitals | null; lifestyle: Lifestyle | null }) {
  const t = useTranslations("practitioner.consultation.tabs");

  return (
    <Tabs defaultValue="vitals">
      <TabsList>
        <TabsTrigger value="vitals">
          {t("vitals")}
          {vitals && vitals.readings.length > 0 ? <span className="text-xs text-muted-foreground">{vitals.readings.length}</span> : null}
        </TabsTrigger>
        <TabsTrigger value="lifestyle">
          {t("lifestyle")}
          {lifestyle && lifestyle.entries.length > 0 ? <span className="text-xs text-muted-foreground">{lifestyle.entries.length}</span> : null}
        </TabsTrigger>
      </TabsList>
      <TabsContent value="vitals" className="pt-3">
        <VitalsPanel appointmentId={appointmentId} vitals={vitals} />
      </TabsContent>
      <TabsContent value="lifestyle" className="pt-3">
        <LifestylePanel appointmentId={appointmentId} lifestyle={lifestyle} />
      </TabsContent>
    </Tabs>
  );
}
