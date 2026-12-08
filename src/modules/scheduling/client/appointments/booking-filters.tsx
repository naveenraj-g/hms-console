"use client";

import { LayoutGridIcon, ListIcon, SearchIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { cn } from "@/lib/utils";
import { PERIODS, emptyFilters, filterDoctors, type Doctor, type DoctorFilters } from "../../entities/booking/directory";
import { useClinicFormat } from "./use-clinic-format";

const unique = (values: string[]) => [...new Set(values)].sort((a, b) => a.localeCompare(b));
const same = (values: string[]) => unique(values).map((value) => ({ value, label: value }));

/** The next two weeks: choose a day to see only the doctors who are free then. Each day says how many are. */
function DayStrip({ dates, today, doctors, filters, onChange }: { dates: string[]; today: string; doctors: Doctor[]; filters: DoctorFilters; onChange: (date: string) => void }) {
  const t = useTranslations("scheduling.appointments.book");
  const format = useClinicFormat();
  const item = "flex min-w-16 shrink-0 flex-col items-center justify-center rounded-lg border px-2 py-1.5 outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50";
  const on = "border-primary bg-primary text-primary-foreground";
  const off = "bg-card hover:border-primary/50";

  return (
    <div role="group" aria-label={t("day")} className="flex gap-2 overflow-x-auto pb-1">
      <button type="button" aria-pressed={!filters.date} onClick={() => onChange("")} className={cn(item, "text-sm font-medium", filters.date ? off : on)}>
        {t("anyDay")}
      </button>
      {dates.map((date) => {
        const count = filterDoctors(doctors, { ...filters, date }).length;
        const active = filters.date === date;
        return (
          <button key={date} type="button" aria-pressed={active} disabled={count === 0 && !active} onClick={() => onChange(date)} className={cn(item, active ? on : off, "disabled:opacity-40")}>
            <span className="text-xs">{date === today ? t("today") : format.weekday(date)}</span>
            <span className="text-lg leading-tight font-semibold">{format.dayNumber(date)}</span>
            <span className={cn("text-[0.65rem] whitespace-nowrap", active ? "text-primary-foreground/80" : "text-muted-foreground")}>{t("doctorCount", { count })}</span>
          </button>
        );
      })}
    </div>
  );
}

export function BookingFilters({
  doctors,
  dates,
  today,
  filters,
  layout,
  onFilters,
  onLayout,
}: {
  doctors: Doctor[];
  dates: string[];
  today: string;
  filters: DoctorFilters;
  layout: "cards" | "list";
  onFilters: (filters: DoctorFilters) => void;
  onLayout: (layout: "cards" | "list") => void;
}) {
  const t = useTranslations("scheduling.appointments.book");
  const set = (change: Partial<DoctorFilters>) => onFilters({ ...filters, ...change });
  const filtered = Object.values(filters).some((value) => value !== "");

  const selects: { key: "category" | "specialty" | "gender" | "language" | "period"; label: string; all: string; options: { value: string; label: string }[] }[] = [
    { key: "category", label: t("category"), all: t("allCategories"), options: same(doctors.map((d) => d.category)) },
    { key: "specialty", label: t("specialty"), all: t("allSpecialties"), options: same(doctors.map((d) => d.specialtyName)) },
    { key: "period", label: t("time"), all: t("anyTime"), options: PERIODS.map((value) => ({ value, label: t(`period.${value}`) })) },
    { key: "gender", label: t("gender"), all: t("anyGender"), options: (["female", "male"] as const).map((value) => ({ value, label: t(value) })) },
    { key: "language", label: t("language"), all: t("anyLanguage"), options: same(doctors.flatMap((d) => d.languages)) },
  ];

  return (
    <div className="flex flex-col gap-3">
      <DayStrip dates={dates} today={today} doctors={doctors} filters={filters} onChange={(date) => set({ date })} />
      <div className="flex items-center gap-2">
        <div className="relative min-w-0 flex-1">
          <SearchIcon className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input type="search" aria-label={t("search")} placeholder={t("search")} value={filters.search} onChange={(event) => set({ search: event.target.value })} className="ps-8" />
        </div>
        <div role="group" aria-label={t("view.label")} className="flex gap-1">
          {(["cards", "list"] as const).map((value) => (
            <Button key={value} type="button" variant={layout === value ? "secondary" : "ghost"} size="icon" aria-pressed={layout === value} aria-label={t(`view.${value}`)} title={t(`view.${value}`)} onClick={() => onLayout(value)}>
              {value === "cards" ? <LayoutGridIcon aria-hidden="true" /> : <ListIcon aria-hidden="true" />}
            </Button>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {selects.map((select) => (
          <NativeSelect key={select.key} aria-label={select.label} value={filters[select.key]} onChange={(event) => set({ [select.key]: event.target.value })}>
            <NativeSelectOption value="">{select.all}</NativeSelectOption>
            {select.options.map((option) => (
              <NativeSelectOption key={option.value} value={option.value}>
                {option.label}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        ))}
        {filtered ? (
          <Button type="button" variant="ghost" onClick={() => onFilters(emptyFilters)}>
            {t("clear")}
          </Button>
        ) : null}
      </div>
    </div>
  );
}
