"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { ActivityIcon, ArrowRightIcon, CalendarIcon, CheckCircle2Icon, ClockIcon, XCircleIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "@/i18n/navigation";
import { statusTone } from "@/modules/shared/entities/status-tone";
import { SAMPLE_APPOINTMENTS, SAMPLE_MONTHLY_STATS } from "./mock-data";

const RANGES = ["1W", "1M", "3M", "6M", "1Y"] as const;

export function PatientDashboard() {
  const t = useTranslations("patients.portal.dashboard");
  const s = useTranslations("patients.portal.statuses");
  const [range, setRange] = useState<(typeof RANGES)[number]>("1M");

  const total = SAMPLE_APPOINTMENTS.length;
  const pending = SAMPLE_APPOINTMENTS.filter((a) => a.status === "pending").length;
  const completed = SAMPLE_APPOINTMENTS.filter((a) => a.status === "completed").length;
  const cancelled = SAMPLE_APPOINTMENTS.filter((a) => a.status === "cancelled").length;

  const activeTotal = pending + completed;
  const pendingPct = activeTotal ? Math.round((pending / activeTotal) * 100) : 0;
  const completedPct = activeTotal ? 100 - pendingPct : 0;

  const stats = [
    { key: "total", count: total, subtitle: t("kpi.totalHint"), icon: CalendarIcon },
    { key: "pending", count: pending, subtitle: t("kpi.pendingHint"), icon: ClockIcon },
    { key: "completed", count: completed, subtitle: t("kpi.completedHint"), icon: CheckCircle2Icon },
    { key: "cancelled", count: cancelled, subtitle: t("kpi.cancelledHint"), icon: XCircleIcon },
  ] as const;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.key}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">{t(`kpi.${item.key}`)}</CardTitle>
                <Icon className="size-4 text-muted-foreground" aria-hidden="true" />
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="text-3xl font-bold">{item.count}</div>
                <p className="text-xs text-muted-foreground">{item.subtitle}</p>
                <Link
                  href="/patient/appointments"
                  className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                >
                  {t("seeDetails")} <ArrowRightIcon className="size-3" />
                </Link>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-start justify-between">
            <div>
              <CardTitle>{t("summary.title")}</CardTitle>
              <CardDescription>{t("summary.subtitle")}</CardDescription>
            </div>
            <Link href="/patient/appointments" className="text-xs font-medium text-primary hover:underline">
              {t("seeDetails")}
            </Link>
          </CardHeader>
          <CardContent className="space-y-4">
            <div
              className="flex items-center gap-3"
              role="img"
              aria-label={t("summary.chartAlt", { pending: pendingPct, completed: completedPct })}
            >
              <div className="h-3 flex-1 overflow-hidden rounded-full bg-muted">
                <div className="flex h-full">
                  <div className="bg-amber-500" style={{ width: `${pendingPct}%` }} />
                  <div className="bg-emerald-600" style={{ width: `${completedPct}%` }} />
                </div>
              </div>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <span className="size-2.5 rounded-full bg-amber-500" />
                  {s("pending")}
                </span>
                <span className="font-medium">{pendingPct}%</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <span className="size-2.5 rounded-full bg-emerald-600" />
                  {s("completed")}
                </span>
                <span className="font-medium">{completedPct}%</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>{t("chart.title")}</CardTitle>
            <CardDescription>{t("chart.subtitle")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div
              role="img"
              aria-label={t("chart.chartAlt")}
              className="grid grid-cols-7 items-end gap-3 pt-2"
              style={{ height: 150 }}
            >
              {SAMPLE_MONTHLY_STATS.map((m) => (
                <div key={m.month} className="flex h-full flex-col items-center justify-end gap-1.5">
                  <div className="flex w-full items-end justify-center gap-1" style={{ height: 110 }}>
                    <div
                      className="w-3 rounded-t bg-primary/80"
                      style={{ height: `${Math.max(m.booked * 28, 8)}px` }}
                      title={`${t("chart.booked")}: ${m.booked}`}
                    />
                    <div
                      className="w-3 rounded-t bg-emerald-600"
                      style={{ height: `${Math.max(m.completed * 28, 4)}px` }}
                      title={`${t("chart.completed")}: ${m.completed}`}
                    />
                  </div>
                  <span className="text-xs text-muted-foreground">{m.month}</span>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-4 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-sm bg-primary/80" /> {t("chart.booked")}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-sm bg-emerald-600" /> {t("chart.completed")}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>{t("recent.title")}</CardTitle>
              <CardDescription>{t("recent.subtitle")}</CardDescription>
            </div>
            <Link href="/patient/appointments" className="text-xs font-medium text-primary hover:underline">
              {t("seeAll")}
            </Link>
          </CardHeader>
          <CardContent>
            <div className="divide-y">
              {SAMPLE_APPOINTMENTS.slice(0, 4).map((apt) => (
                <div key={apt.id} className="flex items-center justify-between gap-4 py-3 text-sm">
                  <div>
                    <p className="font-medium">{apt.doctor}</p>
                    <p className="text-xs text-muted-foreground">
                      {apt.date} · {apt.time}
                    </p>
                  </div>
                  <Badge variant={statusTone(apt.status === "completed" ? "active" : "inactive")}>
                    {s(apt.status)}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle>{t("vitals.title")}</CardTitle>
              <CardDescription>{t("vitals.subtitle")}</CardDescription>
            </div>
            <div className="flex gap-1 rounded-md border p-0.5" role="tablist" aria-label={t("vitals.title")}>
              {RANGES.map((r) => (
                <button
                  key={r}
                  type="button"
                  role="tab"
                  aria-selected={range === r}
                  onClick={() => setRange(r)}
                  className={`rounded px-2 py-1 text-xs font-medium ${
                    range === r ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </CardHeader>
          <CardContent
            aria-live="polite"
            className="flex min-h-44 flex-col items-center justify-center gap-2 text-center text-sm text-muted-foreground"
          >
            <ActivityIcon className="size-8 opacity-40" aria-hidden="true" />
            <p>{t("vitals.empty", { range })}</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
