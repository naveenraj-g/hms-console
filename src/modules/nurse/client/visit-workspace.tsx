"use client";

import { ArrowLeftIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { parseAsStringLiteral, useQueryState } from "nuqs";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { useDateTime } from "@/modules/shared/client/datetime/use-date-time";
import { humanizeCode } from "@/modules/shared/entities/humanize";
import { nursePaths } from "../entities/paths";
import type { NurseVisit } from "../entities/visit";
import type { Lifestyle } from "../entities/lifestyle";
import type { Vitals } from "../entities/vitals";
import { LifestyleTab } from "./lifestyle-tab";
import { VitalsTab } from "./vitals-tab";

const TABS = ["vitals", "lifestyle"] as const;

/** One appointment: who it is and, in tabs, what the nurse records (vitals, lifestyle). The open tab is `?tab=`, so a form returns to the tab it came from. */
export function VisitWorkspace({ visit, vitals, lifestyle }: { visit: NurseVisit; vitals: Vitals; lifestyle: Lifestyle }) {
  const [tab, setTab] = useQueryState("tab", parseAsStringLiteral(TABS).withDefault("vitals"));
  const t = useTranslations("nurse.vitals");
  const clock = useDateTime();
  const facts = [visit.patient.identifier, visit.patient.gender ? humanizeCode(visit.patient.gender) : "", visit.patient.age === undefined ? "" : t("age", { age: visit.patient.age })].filter(Boolean);

  return (
    <div className="flex flex-col gap-4">
      <Link href={nursePaths.outpatient} className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "-ms-2 w-fit")}>
        <ArrowLeftIcon aria-hidden="true" />
        {t("back")}
      </Link>

      <header className="flex flex-col gap-1 rounded-xl border bg-card p-4">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-xl font-semibold">{visit.patient.name}</h1>
          {facts.length > 0 ? <span className="text-sm text-muted-foreground">{facts.join(", ")}</span> : null}
          <Badge variant="secondary">{humanizeCode(visit.status)}</Badge>
        </div>
        <p className="text-sm text-muted-foreground">
          {[visit.doctor ? t("seeing", { doctor: visit.doctor }) : "", clock.time(visit.start), visit.reason ? t("reason", { reason: visit.reason }) : ""].filter(Boolean).join(" · ")}
        </p>
      </header>

      <Tabs value={tab} onValueChange={(value) => void setTab(value as (typeof TABS)[number])}>
        <TabsList>
          <TabsTrigger value="vitals">{t("tabs.vitals")}</TabsTrigger>
          <TabsTrigger value="lifestyle">{t("tabs.lifestyle")}</TabsTrigger>
        </TabsList>
        <TabsContent value="vitals" className="pt-2">
          <VitalsTab appointmentId={visit.id} vitals={vitals} />
        </TabsContent>
        <TabsContent value="lifestyle" className="pt-2">
          <LifestyleTab appointmentId={visit.id} lifestyle={lifestyle} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
