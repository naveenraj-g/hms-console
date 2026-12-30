"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { LayoutGridIcon, ListIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { statusTone } from "@/modules/shared/entities/status-tone";
import { SAMPLE_APPOINTMENTS, type AppointmentStatus } from "./mock-data";

const STATUS_FILTERS: readonly ("all" | AppointmentStatus)[] = ["all", "pending", "completed", "cancelled"];

export function PatientAppointmentsList() {
  const t = useTranslations("patients.portal.appointments");
  const s = useTranslations("patients.portal.statuses");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"all" | AppointmentStatus>("all");
  const [view, setView] = useState<"table" | "grid">("table");

  const filtered = SAMPLE_APPOINTMENTS.filter((a) => {
    if (status !== "all" && a.status !== status) return false;
    if (!search) return true;
    const q = search.toLowerCase();
    return a.doctor.toLowerCase().includes(q) || a.specialty.toLowerCase().includes(q) || a.reason.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("searchPlaceholder")}
            aria-label={t("searchPlaceholder")}
            className="w-full sm:w-64"
          />
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as "all" | AppointmentStatus)}
            aria-label={t("columns.status")}
            className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm sm:w-auto"
          >
            {STATUS_FILTERS.map((st) => (
              <option key={st} value={st}>
                {st === "all" ? t("allStatuses") : s(st)}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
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
          <Link href="/patient/appointments/book" className={cn(buttonVariants())}>
            {t("book")}
          </Link>
        </div>
      </div>

      {view === "grid" ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((apt) => (
            <Card key={apt.id}>
              <CardHeader className="flex flex-row items-start justify-between gap-2">
                <div>
                  <CardTitle className="text-base">{apt.doctor}</CardTitle>
                  <CardDescription>{apt.specialty}</CardDescription>
                </div>
                <Badge variant={statusTone(apt.status === "completed" ? "active" : "inactive")}>
                  {s(apt.status)}
                </Badge>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <p className="text-muted-foreground">
                  {apt.date} · {apt.time} ({apt.duration})
                </p>
                <p className="line-clamp-2">{apt.reason}</p>
                <Link
                  href={`/patient/appointments/${apt.id}`}
                  className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
                >
                  {t("view")}
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead className="border-b bg-muted/40 text-left text-xs font-medium text-muted-foreground">
              <tr>
                <th className="px-4 py-3">{t("columns.doctor")}</th>
                <th className="px-4 py-3">{t("columns.date")}</th>
                <th className="px-4 py-3">{t("columns.time")}</th>
                <th className="px-4 py-3">{t("columns.status")}</th>
                <th className="px-4 py-3 text-right">{t("columns.actions")}</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {filtered.map((apt) => (
                <tr key={apt.id} className="hover:bg-muted/20">
                  <td className="px-4 py-3">
                    <div className="font-medium">{apt.doctor}</div>
                    <div className="text-xs text-muted-foreground">{apt.specialty}</div>
                  </td>
                  <td className="px-4 py-3">{apt.date}</td>
                  <td className="px-4 py-3">{apt.time}</td>
                  <td className="px-4 py-3">
                    <Badge variant={statusTone(apt.status === "completed" ? "active" : "inactive")}>
                      {s(apt.status)}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/patient/appointments/${apt.id}`}
                      className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
                    >
                      {t("view")}
                    </Link>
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
