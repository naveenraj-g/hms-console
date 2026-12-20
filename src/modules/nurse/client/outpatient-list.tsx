"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { useDateTime } from "@/modules/shared/client/datetime/use-date-time";
import { humanizeCode } from "@/modules/shared/entities/humanize";
import { statusTone } from "@/modules/shared/entities/status-tone";
import { nursePaths } from "../entities/paths";
import type { NurseVisit } from "../entities/visit";

function VisitRows({ visits, done }: { visits: NurseVisit[]; done: boolean }) {
  const t = useTranslations("nurse.outpatient");
  const clock = useDateTime();

  if (visits.length === 0) return <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">{t(done ? "empty.seen" : "empty.waiting")}</p>;

  return (
    <div className="rounded-xl border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t("columns.time")}</TableHead>
            <TableHead>{t("columns.patient")}</TableHead>
            <TableHead>{t("columns.doctor")}</TableHead>
            <TableHead>{t("columns.reason")}</TableHead>
            <TableHead>{t("columns.status")}</TableHead>
            <TableHead className="w-0">
              <span className="sr-only">{t("columns.actions")}</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {visits.map((visit) => (
            <TableRow key={visit.id}>
              <TableCell className="whitespace-nowrap tabular-nums">{clock.time(visit.start)}</TableCell>
              <TableCell>
                <span className="flex flex-col">
                  <span className="font-medium">{visit.patient.name}</span>
                  <span className="text-xs text-muted-foreground">
                    {[visit.patient.identifier, visit.patient.gender ? humanizeCode(visit.patient.gender) : "", visit.patient.age === undefined ? "" : t("age", { age: visit.patient.age })].filter(Boolean).join(", ")}
                  </span>
                </span>
              </TableCell>
              <TableCell>{visit.doctor || "-"}</TableCell>
              <TableCell className="max-w-64 truncate">{visit.reason || "-"}</TableCell>
              <TableCell>
                <Badge variant={statusTone(visit.status)}>{humanizeCode(visit.status)}</Badge>
              </TableCell>
              <TableCell>
                <Link href={nursePaths.visit(visit.id)} className={cn(buttonVariants({ variant: done ? "outline" : "default", size: "sm" }), "whitespace-nowrap")}>
                  {t(done ? "view" : "record")}
                </Link>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

/** Today's appointments of the clinic: those still to be seen first, the ones the doctor has finished on the second tab. */
export function OutpatientList({ visits }: { visits: NurseVisit[] }) {
  const t = useTranslations("nurse.outpatient");
  const [tab, setTab] = useState("waiting");
  const waiting = visits.filter((visit) => visit.status !== "fulfilled");
  const seen = visits.filter((visit) => visit.status === "fulfilled");

  return (
    <Tabs value={tab} onValueChange={setTab}>
      <TabsList>
        <TabsTrigger value="waiting">{t("tabs.waiting", { count: waiting.length })}</TabsTrigger>
        <TabsTrigger value="seen">{t("tabs.seen", { count: seen.length })}</TabsTrigger>
      </TabsList>
      <TabsContent value="waiting">
        <VisitRows visits={waiting} done={false} />
      </TabsContent>
      <TabsContent value="seen">
        <VisitRows visits={seen} done />
      </TabsContent>
    </Tabs>
  );
}
