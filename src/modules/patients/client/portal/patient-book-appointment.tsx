"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { CheckCircle2Icon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { useRouter } from "@/i18n/navigation";
import { SAMPLE_DOCTORS, type PortalDoctor } from "./mock-data";

export function PatientBookAppointment() {
  const t = useTranslations("patients.portal.book");
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [search, setSearch] = useState("");
  const [specialty, setSpecialty] = useState("all");
  const [selectedDoctor, setSelectedDoctor] = useState<PortalDoctor>(SAMPLE_DOCTORS[0]);
  const [date, setDate] = useState("2027-01-10");
  const [slot, setSlot] = useState(SAMPLE_DOCTORS[0].slots[0]);
  const [reason, setReason] = useState("");

  const specialties = Array.from(new Set(SAMPLE_DOCTORS.map((d) => d.specialty)));
  const doctors = SAMPLE_DOCTORS.filter((d) => {
    if (specialty !== "all" && d.specialty !== specialty) return false;
    if (!search) return true;
    const q = search.toLowerCase();
    return d.name.toLowerCase().includes(q) || d.specialty.toLowerCase().includes(q);
  });

  const steps = [
    { id: 1 as const, label: t("steps.selectDoctor") },
    { id: 2 as const, label: t("steps.chooseTime") },
    { id: 3 as const, label: t("steps.confirm") },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {steps.map((item) => (
          <div
            key={item.id}
            className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium ${
              step === item.id
                ? "border-primary bg-primary text-primary-foreground"
                : step > item.id
                  ? "border-emerald-600/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                  : "text-muted-foreground"
            }`}
          >
            <span>{item.id}.</span>
            <span>{item.label}</span>
          </div>
        ))}
      </div>

      {step === 1 ? (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t("searchPlaceholder")}
                aria-label={t("searchPlaceholder")}
                className="w-full sm:w-64"
              />
              <select
                value={specialty}
                onChange={(e) => setSpecialty(e.target.value)}
                aria-label={t("specialtyLabel")}
                className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm sm:w-auto"
              >
                <option value="all">{t("allSpecialties")}</option>
                {specialties.map((sp) => (
                  <option key={sp} value={sp}>
                    {sp}
                  </option>
                ))}
              </select>
            </div>
            <Badge variant="secondary">{t("availableCount", { count: doctors.length })}</Badge>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {doctors.map((doc) => {
              const active = selectedDoctor.id === doc.id;
              return (
                <Card
                  key={doc.id}
                  role="button"
                  tabIndex={0}
                  aria-pressed={active}
                  className={`cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${active ? "border-primary ring-1 ring-primary" : ""}`}
                  onClick={() => {
                    setSelectedDoctor(doc);
                    setSlot(doc.slots[0]);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSelectedDoctor(doc);
                      setSlot(doc.slots[0]);
                    }
                  }}
                >
                  <CardHeader className="flex flex-row items-center gap-3">
                    <div className="flex size-11 items-center justify-center rounded-full bg-primary/10 font-semibold text-primary">
                      {doc.initials}
                    </div>
                    <div>
                      <CardTitle className="text-base">{doc.name}</CardTitle>
                      <CardDescription>{doc.specialty}</CardDescription>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-2 text-xs text-muted-foreground">
                    <p>
                      {doc.clinic} · {doc.mode}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {doc.languages.map((lang) => (
                        <Badge key={lang} variant="outline">
                          {lang}
                        </Badge>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <div className="flex justify-end">
            <Button type="button" onClick={() => setStep(2)}>
              {t("continueTime")}
            </Button>
          </div>
        </div>
      ) : null}

      {step === 2 ? (
        <Card>
          <CardHeader>
            <CardTitle>{selectedDoctor.name}</CardTitle>
            <CardDescription>{selectedDoctor.specialty}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="max-w-xs space-y-1.5">
              <Label htmlFor="book-date">{t("dateLabel")}</Label>
              <Input id="book-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>{t("slotLabel")}</Label>
              <div className="flex flex-wrap gap-2">
                {selectedDoctor.slots.map((item) => (
                  <Button
                    key={item}
                    type="button"
                    size="sm"
                    variant={slot === item ? "default" : "outline"}
                    onClick={() => setSlot(item)}
                  >
                    {item}
                  </Button>
                ))}
              </div>
            </div>
            <div className="flex justify-between pt-2">
              <Button type="button" variant="outline" onClick={() => setStep(1)}>
                {t("back")}
              </Button>
              <Button type="button" onClick={() => setStep(3)}>
                {t("continueConfirm")}
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {step === 3 ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle2Icon className="size-5 text-emerald-600" />
              {t("confirmTitle")}
            </CardTitle>
            <CardDescription>
              {selectedDoctor.name} ({selectedDoctor.specialty}) · {date} · {slot}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="book-reason">{t("reasonLabel")}</Label>
              <Textarea
                id="book-reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder={t("reasonPlaceholder")}
              />
            </div>
            <div className="flex justify-between pt-2">
              <Button type="button" variant="outline" onClick={() => setStep(2)}>
                {t("back")}
              </Button>
              <Button
                type="button"
                onClick={() => {
                  toast.add({
                    type: "success",
                    title: t("booked"),
                    description: t("bookedDetail", { doctor: selectedDoctor.name, date, slot }),
                  });
                  router.push("/patient/appointments");
                }}
              >
                {t("confirmButton")}
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
