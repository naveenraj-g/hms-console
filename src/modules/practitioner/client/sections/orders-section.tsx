"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { statusTone } from "@/modules/shared/entities/status-tone";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { ReportDialog } from "@/modules/shared/client/diagnostics/report-dialog";
import { useDiagnosticsStore } from "@/modules/shared/client/diagnostics/store";
import { currentReports, progressOf, type ReleasedReport } from "@/modules/shared/entities/diagnostics/order";
import { SERVICE_CATALOG } from "../../entities/catalog";
import { PRIORITIES, SERVICE_CATEGORIES, type Priority, type ServiceCategory } from "../../entities/chart";
import type { ServiceRequest } from "../../entities/fhir";
import { CatalogPicker } from "../catalog-picker";
import { EntryList } from "../entry-list";
import { useChartFormat } from "../use-chart-format";

/** Tests and procedures (FHIR ServiceRequests): set how soon, then click what is needed. */
export function OrdersSection({
  orders,
  readOnly,
  onAdd,
  onCancel,
}: {
  orders: ServiceRequest[];
  readOnly: boolean;
  onAdd: (item: { name: string; category: ServiceCategory }, priority: Priority, note: string) => void;
  onCancel: (id: string) => void;
}) {
  const t = useTranslations("practitioner.chart");
  const format = useChartFormat();
  const [priority, setPriority] = useState<Priority>("routine");
  const [note, setNote] = useState("");
  const [otherType, setOtherType] = useState<ServiceCategory>("laboratory");
  const [opened, setOpened] = useState<ReleasedReport | null>(null);
  const work = useDiagnosticsStore((state) => state.work);
  const released = useDiagnosticsStore((state) => state.released);
  const reportFor = (orderId: string) => currentReports(released).find((item) => item.tests.some((test) => test.orderId === orderId));

  return (
    <div className="flex flex-col gap-4">
      {!readOnly ? (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-3">
            <label className="flex items-center gap-2 text-sm font-medium">
              {t("orders.priority")}
              <NativeSelect value={priority} onChange={(event) => setPriority(event.target.value as Priority)} className="font-normal">
                {PRIORITIES.map((value) => (
                  <NativeSelectOption key={value} value={value}>
                    {t(`orders.${value}`)}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </label>
            <Input
              value={note}
              maxLength={200}
              onChange={(event) => setNote(event.target.value)}
              placeholder={t("orders.note")}
              aria-label={t("orders.note")}
              className="min-w-48 flex-1"
            />
          </div>
          <label className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            {t("orders.otherType")}
            <NativeSelect value={otherType} onChange={(event) => setOtherType(event.target.value as ServiceCategory)}>
              {SERVICE_CATEGORIES.map((value) => (
                <NativeSelectOption key={value} value={value}>
                  {t(`orders.${value}`)}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </label>
          <CatalogPicker
            label={t("orders.search")}
            allowOther
            options={SERVICE_CATALOG.map((item) => ({ name: item.name, hint: t(`orders.${item.category}`) }))}
            onPick={(name) => {
              onAdd({ name, category: SERVICE_CATALOG.find((item) => item.name === name)?.category ?? otherType }, priority, note);
              setNote("");
            }}
          />
        </div>
      ) : null}
      <EntryList
        empty={t("orders.empty")}
        action={readOnly ? undefined : { label: t("orders.cancel"), run: onCancel }}
        entries={[...orders].reverse().map((item) => {
          const report = reportFor(item.id);
          const progress = progressOf(item.id, work[item.id], released);
          const declined = work[item.id]?.task?.status === "rejected" ? work[item.id]?.task?.statusReason?.text : undefined;
          return {
            id: item.id,
            title: item.code.text ?? "",
            detail: [
              t(`orders.${(item.category[0]?.text ?? "procedure") as ServiceCategory}`),
              format.dateTime(item.authoredOn),
              item.note?.[0]?.text,
              declined ? t("orders.declinedReason", { reason: declined }) : null,
            ]
              .filter(Boolean)
              .join(" · "),
            badge:
              item.status === "revoked" ? (
                <Badge variant="danger">{t("orders.cancelled")}</Badge>
              ) : report ? (
                <span className="flex flex-wrap items-center justify-end gap-1.5">
                  <Badge variant={statusTone(progress === "preliminary" ? "preliminary" : "completed")}>{t(`orders.progress.${progress === "preliminary" ? "preliminary" : "completed"}`)}</Badge>
                  <Button type="button" size="sm" aria-label={`${t("orders.viewReport")}: ${item.code.text}`} onClick={() => setOpened(report)}>
                    {t("orders.viewReport")}
                  </Button>
                </span>
              ) : (
                <span className="flex flex-wrap justify-end gap-1.5">
                  {progress ? <Badge variant={statusTone(progress)}>{t(`orders.progress.${progress}`)}</Badge> : null}
                  <Badge variant={statusTone(item.priority)}>{t(`orders.${item.priority}`)}</Badge>
                </span>
              ),
            off: item.status === "revoked",
            locked: Boolean(report),
          };
        })}
      />
      <ReportDialog report={opened} all={released} onClose={() => setOpened(null)} />
    </div>
  );
}
