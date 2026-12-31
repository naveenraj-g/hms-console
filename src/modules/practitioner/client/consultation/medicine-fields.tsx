"use client";

import { useId, useState } from "react";
import { useTranslations } from "next-intl";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import {
  DOSE_UNITS,
  DURATION_UNITS,
  PERIOD_UNITS,
  ROUTES,
  DAY_TIME_CODES,
  FOOD_CODES,
  FREQUENCY_PRESETS,
  WHEN_GROUPS,
  derivedQuantity,
  isDoseUnit,
  isDurationUnit,
  isPeriodUnit,
  joinWhen,
  presetOf,
  quantityUnit,
  routeByCode,
  whenOf,
} from "../../entities/medicine-dosage";
import type { ItemData } from "../../entities/note";

type WhenCode = (typeof WHEN_GROUPS)[number]["codes"][number];

const digits = (value: string, max = 4) => value.replace(/\D/g, "").slice(0, max);
/** A number with at most one decimal point (a dose can be 0.5). */
const decimal = (value: string) => {
  const cleaned = value.replace(/[^\d.]/g, "");
  const [whole = "", ...rest] = cleaned.split(".");
  return (rest.length > 0 ? `${whole.slice(0, 5)}.${rest.join("").slice(0, 3)}` : whole.slice(0, 5)).slice(0, 9);
};

/**
 * The dosage of a medicine as numbers and codes: the amount per dose, how it is taken (SNOMED CT route), how many times
 * per period, for how long, whether it is only taken when needed, and the total to give. The total is worked out from the
 * rest until the doctor types their own. Everything is saved as text in `values` and turned into FHIR by the HMS server.
 */
export function MedicineFields({ values, onChange, disabled }: { values: ItemData; onChange: (next: ItemData) => void; disabled?: boolean }) {
  const t = useTranslations("practitioner.consultation.items.medicine");
  const formId = useId();
  // Once the doctor types a total of their own it is no longer replaced by the worked-out one.
  const [manual, setManual] = useState(() => {
    const worked = derivedQuantity(values);
    return Boolean(values.quantity) && String(worked ?? "") !== values.quantity;
  });

  /** Applies a change, then refreshes the total unless the doctor typed one. Empty values are removed. */
  const set = (patch: ItemData) => {
    const next: ItemData = { ...values, ...patch };
    for (const [name, value] of Object.entries(next)) if (value === "") delete next[name];
    if (!manual) {
      const worked = derivedQuantity(next);
      if (worked) next.quantity = String(worked);
      else delete next.quantity;
    }
    // The total is counted in tablets when the dose was in mg of a tablet; the server writes this unit on the supply request.
    const counted = next.quantity ? quantityUnit(next) : undefined;
    if (counted) next.quantity_unit = counted;
    else delete next.quantity_unit;
    onChange(next);
  };

  const preset = presetOf(values);
  const [customOn, setCustomOn] = useState(false);
  const custom = customOn || (!preset && Boolean(values.frequency_count || values.period_value));
  const frequencyValue = custom ? "custom" : (preset?.key ?? "");
  const others = whenOf(values);

  /** One choice of frequency: the times of day it names and how many doses a day that is. "Other" shows the free numbers. */
  const setFrequency = (key: string) => {
    const kept = others.filter((code) => !DAY_TIME_CODES.includes(code));
    if (key === "custom") {
      setCustomOn(true);
      return;
    }
    setCustomOn(false);
    const chosen = FREQUENCY_PRESETS.find((item) => item.key === key);
    if (!chosen) set({ when: joinWhen(kept), frequency_count: "", period_value: "" });
    else set({ when: joinWhen([...kept, ...chosen.codes]), frequency_count: String(chosen.codes.length), period_value: "", period_unit: "d" });
  };

  /** One choice of food relation (before, after or with a meal), kept beside the times of day. */
  const setFood = (code: string) => set({ when: joinWhen([...others.filter((c) => !FOOD_CODES.includes(c)), ...(code ? [code] : [])]) });

  const legacy = [values.dose, values.frequency, values.duration].filter(Boolean).join(" · ");
  const asNeeded = values.as_needed === "true";
  const worked = derivedQuantity(values);

  return (
    // A container, not the screen, decides the layout: with the AI panel open the form is narrow even on a wide laptop.
    <div className="@container sm:col-span-2">
      <div className="grid gap-x-6 gap-y-3 @2xl:grid-cols-2">
      {legacy && !values.dose_value && !values.frequency_count && !values.duration_value ? (
        <p className="text-sm text-muted-foreground @2xl:col-span-2">{t("written", { text: legacy })}</p>
      ) : null}

      <Row id={`${formId}-dose`} label={t("dose")}>
        <div className="flex gap-2">
          <Input
            id={`${formId}-dose`}
            className="w-24"
            inputMode="decimal"
            placeholder={t("amount")}
            aria-label={t("amount")}
            value={values.dose_value ?? ""}
            disabled={disabled}
            onChange={(event) => set({ dose_value: decimal(event.target.value) })}
          />
          <NativeSelect aria-label={t("doseUnit")} className="min-w-0 flex-1" value={values.dose_unit ?? ""} disabled={disabled} onChange={(event) => set({ dose_unit: event.target.value })}>
            <NativeSelectOption value="">{t("doseUnit")}</NativeSelectOption>
            {DOSE_UNITS.map((unit) => (
              <NativeSelectOption key={unit} value={unit}>
                {t(`units.${unit}`)}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
      </Row>

      <Row id={`${formId}-frequency`} label={t("frequency")}>
        <div className="flex items-center gap-3">
          <NativeSelect id={`${formId}-frequency`} className="min-w-0 flex-1" value={frequencyValue} disabled={disabled} onChange={(event) => setFrequency(event.target.value)}>
            <NativeSelectOption value="">{t("choose")}</NativeSelectOption>
            {FREQUENCY_PRESETS.map((item) => (
              <NativeSelectOption key={item.key} value={item.key}>
                {t(`presets.${item.key}`)}
              </NativeSelectOption>
            ))}
            <NativeSelectOption value="custom">{t("other")}</NativeSelectOption>
          </NativeSelect>
          <label className="flex shrink-0 items-center gap-1.5 text-sm" title={t("asNeeded")}>
            <Checkbox checked={asNeeded} disabled={disabled} aria-label={t("asNeeded")} onCheckedChange={(on) => set({ as_needed: on === true ? "true" : "" })} />
            <span className="text-muted-foreground">{t("asNeededShort")}</span>
          </label>
        </div>
      </Row>

      <Row id={`${formId}-duration`} label={t("duration")}>
        <div className="flex gap-2">
          <Input
            id={`${formId}-duration`}
            className="w-24"
            inputMode="numeric"
            value={values.duration_value ?? ""}
            disabled={disabled}
            onChange={(event) => set({ duration_value: digits(event.target.value, 3), ...(values.duration_unit ? {} : { duration_unit: "d" }) })}
          />
          <NativeSelect
            aria-label={t("durationUnit")}
            className="min-w-0 flex-1"
            value={values.duration_unit && isDurationUnit(values.duration_unit) ? values.duration_unit : "d"}
            disabled={disabled}
            onChange={(event) => set({ duration_unit: event.target.value })}
          >
            {DURATION_UNITS.map((unit) => (
              <NativeSelectOption key={unit} value={unit}>
                {t(`durationUnits.${unit}`)}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
      </Row>

      <Row id={`${formId}-food`} label={t("food")}>
        <NativeSelect id={`${formId}-food`} value={others.find((code) => FOOD_CODES.includes(code)) ?? ""} disabled={disabled} onChange={(event) => setFood(event.target.value)}>
          <NativeSelectOption value="">{t("foodNone")}</NativeSelectOption>
          {FOOD_CODES.map((code) => (
            <NativeSelectOption key={code} value={code}>
              {t(`when.${code as WhenCode}`)}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </Row>

      {custom ? (
        <Row id={`${formId}-count`} label={t("customTimes")} wide>
          <div className="flex flex-wrap items-center gap-2">
            <Input
              id={`${formId}-count`}
              className="w-16"
              inputMode="numeric"
              value={values.frequency_count ?? ""}
              disabled={disabled}
              onChange={(event) => set({ frequency_count: digits(event.target.value, 2), ...(values.period_unit ? {} : { period_unit: "d" }) })}
            />
            <span className="text-sm text-muted-foreground">{t("timesEvery")}</span>
            <Input
              aria-label={t("period")}
              className="w-16"
              inputMode="numeric"
              placeholder="1"
              value={values.period_value ?? ""}
              disabled={disabled}
              onChange={(event) => set({ period_value: digits(event.target.value, 2) })}
            />
            <NativeSelect
              aria-label={t("periodUnit")}
              className="w-auto"
              value={values.period_unit && isPeriodUnit(values.period_unit) ? values.period_unit : "d"}
              disabled={disabled}
              onChange={(event) => set({ period_unit: event.target.value })}
            >
              {PERIOD_UNITS.map((unit) => (
                <NativeSelectOption key={unit} value={unit}>
                  {t(`periodUnits.${unit}`)}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </div>
        </Row>
      ) : null}

      <Row id={`${formId}-route`} label={t("route")}>
        <NativeSelect
          id={`${formId}-route`}
          value={routeByCode(values.route_code)?.code ?? ""}
          disabled={disabled}
          onChange={(event) => {
            const route = routeByCode(event.target.value);
            // The route is kept as SNOMED's own name beside its code.
            set({ route: route?.name ?? "", route_code: route?.code ?? "" });
          }}
        >
          <NativeSelectOption value="">{t("routePlaceholder")}</NativeSelectOption>
          {ROUTES.map((route) => (
            <NativeSelectOption key={route.code} value={route.code}>
              {t(`routes.${route.key}`)}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </Row>

      <Row id={`${formId}-quantity`} label={t("quantity")}>
        <div className="flex items-center gap-2">
          <Input
            id={`${formId}-quantity`}
            className="w-24"
            inputMode="numeric"
            value={values.quantity ?? ""}
            disabled={disabled}
            aria-describedby={`${formId}-quantity-hint`}
            onChange={(event) => {
              const typed = decimal(event.target.value);
              setManual(typed !== "");
              // Cleared: the worked-out total comes back.
              const next: ItemData = { ...values };
              if (typed) next.quantity = typed;
              else {
                const again = derivedQuantity(values);
                if (again) next.quantity = String(again);
                else delete next.quantity;
              }
              const counted = next.quantity ? quantityUnit(next) : undefined;
              if (counted) next.quantity_unit = counted;
              else delete next.quantity_unit;
              onChange(next);
            }}
          />
          {quantityUnit(values) && isDoseUnit(quantityUnit(values) ?? "") ? <span className="text-sm text-muted-foreground">{t(`units.${quantityUnit(values) as "tablet"}`)}</span> : null}
        </div>
        <p id={`${formId}-quantity-hint`} className="mt-1 text-xs text-muted-foreground">
          {asNeeded ? t("quantityAsNeeded") : worked && !manual ? t("quantityWorked") : manual ? t("quantityHint") : t("quantityPharmacy")}
        </p>
      </Row>
      </div>
    </div>
  );
}

/** One field laid out like a paper prescription: the name on the left, the control beside it. */
function Row({ id, label, wide, children }: { id: string; label: string; wide?: boolean; children: React.ReactNode }) {
  return (
    <div className={`grid items-start gap-1.5 @sm:grid-cols-[6.5rem_1fr] @sm:gap-3${wide ? " @2xl:col-span-2" : ""}`}>
      <label htmlFor={id} className="text-sm font-medium @sm:pt-2">
        {label}
      </label>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

/**
 * The line under a medicine in the list ("1 tablet · By mouth · 3 per day · for 3 days · Total 9 tablet"). Older entries
 * with only free text show that text as it was written.
 */
export function useMedicineDetails() {
  const t = useTranslations("practitioner.consultation.items.medicine");
  return (data: ItemData): string => {
    const parts: string[] = [];
    const unit = data.dose_unit && isDoseUnit(data.dose_unit) ? t(`units.${data.dose_unit}`) : (data.dose_unit ?? "");
    if (data.dose_value) parts.push([data.dose_value, unit].filter(Boolean).join(" "));
    else if (data.dose) parts.push(data.dose);
    const route = routeByCode(data.route_code);
    if (route) parts.push(t(`routes.${route.key}`));
    else if (data.route) parts.push(data.route);
    if (data.frequency_count && data.period_unit && isPeriodUnit(data.period_unit)) {
      const period = Number(data.period_value) || 1;
      parts.push(
        period === 1
          ? t("summary.perOne", { count: Number(data.frequency_count), unit: t(`unitOne.${data.period_unit}`) })
          : t("summary.perMany", { count: Number(data.frequency_count), period: t(`summary.period.${data.period_unit}`, { value: period }) }),
      );
    } else if (data.frequency) parts.push(data.frequency);
    const when = whenOf(data);
    if (when.length > 0) parts.push(when.map((code) => t(`when.${code as WhenCode}`)).join(", "));
    if (data.duration_value && data.duration_unit && isDurationUnit(data.duration_unit)) parts.push(t(`summary.duration.${data.duration_unit}`, { value: Number(data.duration_value) }));
    else if (data.duration) parts.push(data.duration);
    if (data.as_needed === "true") parts.push(t("summary.asNeeded"));
    if (data.quantity) {
      const counted = data.quantity_unit ?? data.dose_unit;
      parts.push(t("summary.total", { count: data.quantity, unit: counted && isDoseUnit(counted) ? t(`units.${counted}`) : (counted ?? "") }));
    }
    if (data.patient_instruction) parts.push(data.patient_instruction);
    return parts.join(" · ");
  };
}
