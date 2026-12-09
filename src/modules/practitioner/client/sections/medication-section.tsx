"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { TriangleAlertIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { MEDICATION_CATALOG } from "../../entities/catalog";
import { FOOD, FREQUENCIES, ROUTES, type Food, type Frequency, type Prescription, type Route } from "../../entities/chart";
import type { MedicationRequest } from "../../entities/fhir";
import { CatalogPicker } from "../catalog-picker";
import { EntryList } from "../entry-list";
import { useChartFormat } from "../use-chart-format";

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1 text-sm font-medium">
      {label}
      {children}
    </label>
  );
}

/** Medicines (FHIR MedicationRequests): pick the drug, then how to take it. A medicine is stopped, never removed. */
export function MedicationSection({
  medications,
  allergies,
  withDuration,
  readOnly,
  onAdd,
  onStop,
}: {
  medications: MedicationRequest[];
  allergies: string[];
  /** Outpatients take a course home; inpatient medicines run until stopped. */
  withDuration: boolean;
  readOnly: boolean;
  onAdd: (prescription: Prescription) => void;
  onStop: (id: string) => void;
}) {
  const t = useTranslations("practitioner.chart");
  const format = useChartFormat();
  const [name, setName] = useState("");
  const [dose, setDose] = useState("");
  const [frequency, setFrequency] = useState<Frequency>("OD");
  const [route, setRoute] = useState<Route>("oral");
  const [food, setFood] = useState<Food>("");
  const [days, setDays] = useState("5");

  const submit = (event: FormEvent) => {
    event.preventDefault();
    onAdd({ name, dose, frequency, route, food, days: withDuration && days ? Number(days) : null });
    setName("");
    setDose("");
  };

  return (
    <div className="flex flex-col gap-4">
      {!readOnly && allergies.length > 0 ? (
        <p className="flex items-center gap-2 rounded-lg border border-destructive/50 p-2 text-sm text-destructive">
          <TriangleAlertIcon className="size-4 shrink-0" aria-hidden="true" />
          {t("medication.allergy", { list: allergies.join(", ") })}
        </p>
      ) : null}
      {!readOnly && !name ? <CatalogPicker label={t("medication.search")} allowOther options={MEDICATION_CATALOG.map((item) => ({ name: item }))} onPick={setName} /> : null}
      {!readOnly && name ? (
        <form onSubmit={submit} className="flex flex-col gap-3 rounded-lg border bg-muted/40 p-3">
          <p className="font-semibold">{name}</p>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-3">
            <Field label={t("medication.dose")}>
              <Input required autoFocus value={dose} maxLength={60} placeholder={t("medication.dosePlaceholder")} onChange={(event) => setDose(event.target.value)} className="font-normal" />
            </Field>
            <Field label={t("medication.frequency")}>
              <NativeSelect value={frequency} onChange={(event) => setFrequency(event.target.value as Frequency)} className="w-full font-normal">
                {FREQUENCIES.map((value) => (
                  <NativeSelectOption key={value} value={value}>
                    {t(`medication.frequencies.${value}`)}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </Field>
            <Field label={t("medication.route")}>
              <NativeSelect value={route} onChange={(event) => setRoute(event.target.value as Route)} className="w-full font-normal">
                {ROUTES.map((value) => (
                  <NativeSelectOption key={value} value={value}>
                    {t(`medication.routes.${value}`)}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </Field>
            <Field label={t("medication.food")}>
              <NativeSelect value={food} onChange={(event) => setFood(event.target.value as Food)} className="w-full font-normal">
                {FOOD.map((value) => (
                  <NativeSelectOption key={value || "any"} value={value}>
                    {t(`medication.foods.${value || "any"}`)}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </Field>
            {withDuration ? (
              <Field label={t("medication.days")}>
                <Input type="number" min={1} max={365} value={days} onChange={(event) => setDays(event.target.value)} className="font-normal" />
              </Field>
            ) : null}
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setName("")}>
              {t("medication.back")}
            </Button>
            <Button type="submit">{t("medication.add")}</Button>
          </div>
        </form>
      ) : null}
      <EntryList
        empty={t("medication.empty")}
        action={readOnly ? undefined : { label: t("medication.stop"), run: onStop }}
        entries={[...medications].reverse().map((item) => {
          const dosage = item.dosageInstruction[0];
          const supply = item.dispenseRequest?.expectedSupplyDuration.value;
          return {
            id: item.id,
            title: item.medicationCodeableConcept.text ?? "",
            detail: [
              dosage.text,
              t(`medication.frequencies.${(dosage.timing?.code.text ?? "OD") as Frequency}`),
              t(`medication.routes.${(dosage.route?.text ?? "oral") as Route}`),
              dosage.additionalInstruction ? t(`medication.foods.${dosage.additionalInstruction[0].text as "before"}`) : "",
              supply ? t("medication.forDays", { count: supply }) : "",
              format.dateTime(item.authoredOn),
            ]
              .filter(Boolean)
              .join(" · "),
            badge: item.status === "stopped" ? <Badge variant="outline">{t("medication.stopped")}</Badge> : undefined,
            off: item.status === "stopped",
          };
        })}
      />
    </div>
  );
}
