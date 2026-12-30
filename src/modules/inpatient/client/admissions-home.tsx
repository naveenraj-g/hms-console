"use client";

import { useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { Admission } from "@/modules/shared/entities/admission";
import { AdmissionsList, type AdmissionActions } from "./admissions-list";

/**
 * The coordinator's start page: the stays waiting for a bed first (the doctors' requests and the plans), the patient list
 * (to open a patient and admit them directly) on the second tab. It opens on the waiting list when someone is waiting.
 */
export function AdmissionsHome({ waiting, inHospital, actions, patients }: { waiting: Admission[]; inHospital: Admission[]; actions: AdmissionActions; patients: ReactNode }) {
  const t = useTranslations("inpatient.admissions");
  const [tab, setTab] = useState(waiting.length > 0 ? "waiting" : "patients");
  return (
    <Tabs value={tab} onValueChange={setTab}>
      <TabsList>
        <TabsTrigger value="waiting">{t("tabs.waiting", { count: waiting.length })}</TabsTrigger>
        <TabsTrigger value="inHospital">{t("tabs.inHospital", { count: inHospital.length })}</TabsTrigger>
        <TabsTrigger value="patients">{t("tabs.patients")}</TabsTrigger>
      </TabsList>
      <TabsContent value="waiting">
        <AdmissionsList admissions={waiting} actions={actions} showPatient emptyKey="waiting" />
      </TabsContent>
      <TabsContent value="inHospital">
        <AdmissionsList admissions={inHospital} actions={actions} showPatient emptyKey="inHospital" />
      </TabsContent>
      <TabsContent value="patients">{patients}</TabsContent>
    </Tabs>
  );
}
