"use client";

import { useTranslations } from "next-intl";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FhirJsonBlock } from "./fhir-json-block";

/** One FHIR resource of a record: a tab title (the resource type) and the resource. */
export interface FhirJsonResource {
  title: string;
  fhir: Record<string, unknown>;
}

/**
 * The "FHIR JSON" view of a record that points to other records (an appointment, its referral, the referral's
 * letters): one tab per resource, each the same code view as a single record. Several resources of one type are
 * numbered ("DocumentReference 1", "DocumentReference 2").
 */
export function FhirJsonTabs({ resources }: { resources: FhirJsonResource[] }) {
  const t = useTranslations("fhirForm.quickView");
  const count = (title: string) => resources.filter((item) => item.title === title).length;
  const seen: Record<string, number> = {};
  const tabs = resources.map((item, index) => {
    seen[item.title] = (seen[item.title] ?? 0) + 1;
    return { value: String(index), label: count(item.title) > 1 ? `${item.title} ${seen[item.title]}` : item.title, json: JSON.stringify(item.fhir, null, 2) };
  });

  return (
    <Tabs defaultValue="0" className="flex h-full min-h-0 flex-col gap-3">
      {/* The base list is one row high (h-8); with many resources (a vitals reading has up to a dozen) the tabs wrap, so the list must grow with its rows or they spill over the code below. */}
      <TabsList aria-label={t("resources")} className="w-fit max-w-full flex-wrap justify-start gap-1 group-data-horizontal/tabs:h-auto">
        {tabs.map((tab) => (
          <TabsTrigger key={tab.value} value={tab.value} className="h-7 flex-none px-3">
            {tab.label}
          </TabsTrigger>
        ))}
      </TabsList>
      {tabs.map((tab) => (
        <TabsContent key={tab.value} value={tab.value} className="min-h-0 flex-1 overflow-hidden">
          <FhirJsonBlock json={tab.json} />
        </TabsContent>
      ))}
    </Tabs>
  );
}
