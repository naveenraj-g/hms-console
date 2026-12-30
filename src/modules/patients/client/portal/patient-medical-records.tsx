"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import {
  ArrowLeftIcon,
  CalendarIcon,
  ChevronRightIcon,
  ClockIcon,
  FileTextIcon,
  LayoutGridIcon,
  ListIcon,
  SlidersHorizontalIcon,
  TimerIcon,
  UploadIcon,
  UserIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import { statusTone } from "@/modules/shared/entities/status-tone";
import { SAMPLE_APPOINTMENTS, type PortalAppointment } from "./mock-data";

function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  return y && m && d ? `${d}-${m}-${y}` : iso;
}

export function PatientMedicalRecords() {
  const t = useTranslations("patients.portal.medicalRecords");
  const s = useTranslations("patients.portal.statuses");
  const [search, setSearch] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [view, setView] = useState<"grid" | "table">("grid");
  const [selected, setSelected] = useState<PortalAppointment | null>(null);
  const [uploaded, setUploaded] = useState<Record<string, string>>({});

  const completed = SAMPLE_APPOINTMENTS.filter((a) => {
    if (a.status !== "completed") return false;
    if (dateFilter && a.date !== dateFilter) return false;
    if (!search) return true;
    const q = search.toLowerCase();
    return a.doctor.toLowerCase().includes(q) || a.reason.toLowerCase().includes(q);
  });

  if (selected) {
    return (
      <div className="space-y-6">
        <Button type="button" variant="outline" size="sm" onClick={() => setSelected(null)}>
          <ArrowLeftIcon className="me-1.5 size-4" />
          {t("back")}
        </Button>

        <Card>
          <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-2">
            <div>
              <CardTitle>{selected.doctor}</CardTitle>
              <CardDescription>
                {formatDate(selected.date)} · {selected.time} ({selected.duration}) — {selected.reason}
              </CardDescription>
            </div>
            <Badge variant={statusTone("active")}>{s("completed")}</Badge>
          </CardHeader>
        </Card>

        <div className="space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">{t("ordersHeading")}</h2>
          {selected.orders.length === 0 ? (
            <Card>
              <CardContent className="py-6 text-center text-sm text-muted-foreground">{t("noOrders")}</CardContent>
            </Card>
          ) : (
            selected.orders.map((order) => {
              const file = uploaded[order.id] ?? order.uploadedFile;
              return (
                <Card key={order.id}>
                  <CardContent className="flex flex-wrap items-center justify-between gap-4 py-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <FileTextIcon className="size-4 text-muted-foreground" />
                        <span className="font-medium">{order.name}</span>
                        <Badge variant={file ? "default" : "secondary"}>
                          {file ? t("uploadedBadge") : t("openBadge")}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {formatDate(selected.date)} · {selected.doctor} · {file ? file : t("noUploads")}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        const mockFile = `${order.id}-result.pdf`;
                        setUploaded((prev) => ({ ...prev, [order.id]: mockFile }));
                        toast.add({
                          type: "success",
                          title: t("uploadDone"),
                          description: t("uploadDoneDetail", { name: order.name }),
                        });
                      }}
                    >
                      <UploadIcon className="me-1.5 size-4" />
                      {t("uploadButton")}
                    </Button>
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{t("sectionLabel")}</p>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("searchPlaceholder")}
            aria-label={t("searchPlaceholder")}
            className="w-full sm:w-56"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="border-dashed"
            onClick={() => setShowDatePicker((prev) => !prev)}
          >
            <CalendarIcon className="me-1.5 size-3.5" />
            {dateFilter ? formatDate(dateFilter) : t("dateFilter")}
          </Button>
          {showDatePicker ? (
            <div className="flex items-center gap-1.5">
              <Input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="h-8 w-auto text-xs"
              />
              {dateFilter ? (
                <Button type="button" variant="ghost" size="sm" onClick={() => setDateFilter("")}>
                  {t("clearDate")}
                </Button>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto">
          <Button type="button" variant="outline" size="sm" className="hidden sm:inline-flex" disabled>
            <SlidersHorizontalIcon className="me-1.5 size-3.5" />
            {t("columnsButton")}
          </Button>
          <div className="flex rounded-md border p-0.5">
            <Button
              type="button"
              variant={view === "table" ? "secondary" : "ghost"}
              size="icon-sm"
              aria-label={t("tableView")}
              onClick={() => setView("table")}
            >
              <ListIcon className="size-4" />
            </Button>
            <Button
              type="button"
              variant={view === "grid" ? "secondary" : "ghost"}
              size="icon-sm"
              aria-label={t("gridView")}
              onClick={() => setView("grid")}
            >
              <LayoutGridIcon className="size-4" />
            </Button>
          </div>
        </div>
      </div>

      {view === "grid" ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {completed.map((apt) => (
            <Card key={apt.id} className="flex flex-col justify-between">
              <CardContent className="space-y-3 pt-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-sm font-semibold">
                    <CalendarIcon className="size-4 text-emerald-600" aria-hidden="true" />
                    {formatDate(apt.date)}
                  </span>
                  <Badge variant="outline">{s("completed")}</Badge>
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <ClockIcon className="size-3.5" aria-hidden="true" />
                    {apt.time}
                  </span>
                  <span className="flex items-center gap-1">
                    <TimerIcon className="size-3.5" aria-hidden="true" />
                    {apt.duration}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <UserIcon className="size-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{apt.doctor}</span>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-1 w-full justify-center"
                  onClick={() => setSelected(apt)}
                >
                  {t("viewOrders")}
                  <ChevronRightIcon className="ms-1 size-3.5" />
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead className="border-b bg-muted/40 text-left text-xs font-medium text-muted-foreground">
              <tr>
                <th className="px-4 py-3">{t("table.date")}</th>
                <th className="px-4 py-3">{t("table.time")}</th>
                <th className="px-4 py-3">{t("table.doctor")}</th>
                <th className="px-4 py-3">{t("table.status")}</th>
                <th className="px-4 py-3 text-right">{t("table.actions")}</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {completed.map((apt) => (
                <tr key={apt.id} className="hover:bg-muted/20">
                  <td className="px-4 py-3 font-medium">{formatDate(apt.date)}</td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {apt.time} · {apt.duration}
                  </td>
                  <td className="px-4 py-3">{apt.doctor}</td>
                  <td className="px-4 py-3">
                    <Badge variant="outline">{s("completed")}</Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button type="button" variant="outline" size="sm" onClick={() => setSelected(apt)}>
                      {t("viewOrders")}
                      <ChevronRightIcon className="ms-1 size-3.5" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
