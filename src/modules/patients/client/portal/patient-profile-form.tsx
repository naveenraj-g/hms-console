"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/components/ui/toast";
import { SAMPLE_PATIENT_PROFILE } from "./mock-data";

export function PatientProfileForm() {
  const t = useTranslations("patients.portal.profile");
  const [form, setForm] = useState(SAMPLE_PATIENT_PROFILE);

  const update = (key: keyof typeof form, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    toast.add({ type: "success", title: t("saved"), description: t("savedDetail") });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{t("photo.title")}</CardTitle>
          <CardDescription>{t("photo.hint")}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-4">
          <div className="flex size-16 items-center justify-center rounded-full bg-primary/10 text-lg font-semibold text-primary">
            {form.firstName[0]}
            {form.lastName[0]}
          </div>
          <Button type="button" variant="outline" size="sm">
            {t("photo.change")}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("personal.title")}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="firstName">{t("personal.firstName")}</Label>
            <Input id="firstName" value={form.firstName} onChange={(e) => update("firstName", e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="lastName">{t("personal.lastName")}</Label>
            <Input id="lastName" value={form.lastName} onChange={(e) => update("lastName", e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="dob">{t("personal.dob")}</Label>
            <Input id="dob" type="date" value={form.dob} onChange={(e) => update("dob", e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="gender">{t("personal.gender")}</Label>
            <select
              id="gender"
              value={form.gender}
              onChange={(e) => update("gender", e.target.value)}
              className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs"
            >
              <option value="male">{t("personal.genders.male")}</option>
              <option value="female">{t("personal.genders.female")}</option>
              <option value="other">{t("personal.genders.other")}</option>
            </select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("contact.title")}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="mobile">{t("contact.mobile")}</Label>
            <Input id="mobile" value={form.mobile} onChange={(e) => update("mobile", e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="altMobile">{t("contact.altMobile")}</Label>
            <Input id="altMobile" value={form.altMobile} onChange={(e) => update("altMobile", e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="email">{t("contact.email")}</Label>
            <Input id="email" type="email" value={form.email} onChange={(e) => update("email", e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="altEmail">{t("contact.altEmail")}</Label>
            <Input id="altEmail" type="email" value={form.altEmail} onChange={(e) => update("altEmail", e.target.value)} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("address.title")}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="street">{t("address.street")}</Label>
            <Input id="street" value={form.street} onChange={(e) => update("street", e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="city">{t("address.city")}</Label>
            <Input id="city" value={form.city} onChange={(e) => update("city", e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="state">{t("address.state")}</Label>
            <Input id="state" value={form.state} onChange={(e) => update("state", e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="postalCode">{t("address.postalCode")}</Label>
            <Input id="postalCode" value={form.postalCode} onChange={(e) => update("postalCode", e.target.value)} />
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button type="submit">{t("save")}</Button>
      </div>
    </form>
  );
}
