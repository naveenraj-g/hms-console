"use client";

import { useTranslations } from "next-intl";
import { ArrowLeftIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { statusTone } from "@/modules/shared/entities/status-tone";
import { SAMPLE_APPOINTMENTS } from "./mock-data";

export function PatientAppointmentDetails({ id }: { id: string }) {
  const t = useTranslations("patients.portal.appointmentDetail");
  const s = useTranslations("patients.portal.statuses");
  const apt = SAMPLE_APPOINTMENTS.find((item) => item.id === id);

  if (!apt) {
    return (
      <div className="space-y-6">
        <Link href="/patient/appointments" className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
          <ArrowLeftIcon className="me-1.5 size-4" />
          {t("back")}
        </Link>
        <Card>
          <CardHeader>
            <CardTitle>{t("notFoundTitle")}</CardTitle>
            <CardDescription>{t("notFoundDescription")}</CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link href="/patient/appointments" className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
        <ArrowLeftIcon className="me-1.5 size-4" />
        {t("back")}
      </Link>

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-2">
          <div>
            <CardTitle>{apt.doctor}</CardTitle>
            <CardDescription>
              {apt.specialty} · {apt.date} · {apt.time} ({apt.duration})
            </CardDescription>
          </div>
          <Badge variant={statusTone(apt.status === "completed" ? "active" : "inactive")}>{s(apt.status)}</Badge>
        </CardHeader>
        <CardContent>
          <p className="text-sm">{apt.reason}</p>
        </CardContent>
      </Card>

      <Tabs defaultValue="intake">
        <TabsList>
          <TabsTrigger value="intake">{t("intakeTab")}</TabsTrigger>
          <TabsTrigger value="doctor">{t("doctorTab")}</TabsTrigger>
        </TabsList>
        <TabsContent value="intake" className="pt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{t("intakeTab")}</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">{apt.intakeSummary}</CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="doctor" className="pt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{t("doctorTab")}</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">{apt.doctorNotes}</CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
