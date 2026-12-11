"use client";

import type { ReactNode } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { statusTone } from "@/modules/shared/entities/status-tone";
import type { Address, CodeableConcept, Coding, ContactPoint, HumanName, Identifier, Period, Reference } from "@/modules/shared/entities/fhir";

/**
 * Read-only building blocks for the "Details" tab of a quick view. Every block shows "Not recorded" for an
 * empty value, so a record always reads the same way, filled or not. Texts are in `fhirForm.view`.
 */

const hasText = (value: ReactNode) => value !== undefined && value !== null && value !== "" && value !== false;

function NotRecorded() {
  const t = useTranslations("fhirForm.view");
  return <span className="text-muted-foreground">{t("notRecorded")}</span>;
}

/** A titled group of fields (one tab of the form becomes one section). */
export function ViewSection({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <section className="space-y-3 border-b py-5 first:pt-0 last:border-b-0">
      <h3 className="text-sm font-semibold">{title}</h3>
      {children}
    </section>
  );
}

/** Fields laid out two to a row on a wide drawer. */
export function ViewGrid({ children }: { children: ReactNode }) {
  return <dl className="grid gap-x-6 gap-y-4 @md:grid-cols-2">{children}</dl>;
}

/** One label and its value. */
export function ViewField({ label, children, wide }: { label: ReactNode; children?: ReactNode; wide?: boolean }) {
  return (
    <div className={wide ? "@md:col-span-2" : undefined}>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 text-sm wrap-break-word">{hasText(children) ? children : <NotRecorded />}</dd>
    </div>
  );
}

/** A list of values, one per line, or "Not recorded". */
export function ViewList({ items }: { items: ReactNode[] }) {
  const shown = items.filter(hasText);
  if (shown.length === 0) return <NotRecorded />;
  return (
    <ul className="space-y-1.5">
      {shown.map((item, index) => (
        <li key={index}>{item}</li>
      ))}
    </ul>
  );
}

/** Active or not, as a badge. */
export function ViewActive({ active }: { active: boolean }) {
  const t = useTranslations("fhirForm.view");
  return <Badge variant={statusTone(active ? "active" : "inactive")}>{active ? t("active") : t("inactive")}</Badge>;
}

export function ViewYesNo({ value }: { value: boolean }) {
  const t = useTranslations("fhirForm.view");
  return <>{value ? t("yes") : t("no")}</>;
}

/** A date or date and time in the reader's language and time zone. Partial dates ("2026", "2026-05") are shown as stored. */
export function useWhen() {
  const format = useFormatter();
  return (value: string) => {
    if (!value) return "";
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      const [year, month, day] = value.split("-").map(Number);
      return format.dateTime(new Date(year, month - 1, day), { dateStyle: "medium" });
    }
    if (/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(value)) {
      const date = new Date(value.replace(" ", "T"));
      if (!Number.isNaN(date.getTime())) return format.dateTime(date, { dateStyle: "medium", timeStyle: "short" });
    }
    return value;
  };
}

export function ViewWhen({ value }: { value: string }) {
  const when = useWhen();
  return <>{when(value)}</>;
}

/** The codes of a concept (name and code) and its free text. */
export function ViewConcept({ value }: { value: CodeableConcept }) {
  if (value.coding.length === 0 && !value.text) return <NotRecorded />;
  return (
    <div className="space-y-1">
      {value.coding.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {value.coding.map((coding, index) => (
            <Badge key={index} variant="secondary" className="h-auto gap-1.5 py-0.5">
              <span>{coding.display || coding.code}</span>
              {coding.display && coding.code ? <span className="text-muted-foreground">{coding.code}</span> : null}
            </Badge>
          ))}
        </div>
      ) : null}
      {value.text ? <p>{value.text}</p> : null}
    </div>
  );
}

/** A single Coding (system, code, display). */
export function ViewCoding({ value }: { value: Coding }) {
  if (!value.code && !value.display) return <NotRecorded />;
  return (
    <>
      {value.display || value.code}
      {value.display && value.code ? <span className="ms-1.5 text-muted-foreground">{value.code}</span> : null}
    </>
  );
}

/** A link to another record: its name, or the link itself when the name was not stored. */
export function ViewReference({ value }: { value: Reference }) {
  const text = value.display || value.reference;
  if (!text) return <NotRecorded />;
  return (
    <>
      {text}
      {value.display && value.reference ? <span className="ms-1.5 font-mono text-xs text-muted-foreground">{value.reference}</span> : null}
    </>
  );
}

export function ViewReferences({ values }: { values: Reference[] }) {
  return <ViewList items={values.filter((value) => value.reference || value.display).map((value, index) => <ViewReference key={index} value={value} />)} />;
}

export function ViewConcepts({ values }: { values: CodeableConcept[] }) {
  return <ViewList items={values.filter((value) => value.coding.length > 0 || value.text).map((value, index) => <ViewConcept key={index} value={value} />)} />;
}

/** From and until, or "from … (ongoing)". */
export function ViewPeriod({ value }: { value: Period }) {
  const t = useTranslations("fhirForm.view");
  const when = useWhen();
  if (!value.start && !value.end) return <NotRecorded />;
  return (
    <>
      {value.start ? when(value.start) : "…"} – {value.end ? when(value.end) : t("ongoing")}
    </>
  );
}

export function ViewIdentifier({ value }: { value: Identifier }) {
  const type = value.type.coding[0]?.display || value.type.text;
  return (
    <div>
      <span className="font-medium">{value.value}</span>
      {type ? <span className="ms-1.5 text-muted-foreground">{type}</span> : null}
      {value.system ? <div className="font-mono text-xs break-all text-muted-foreground">{value.system}</div> : null}
    </div>
  );
}

export function ViewIdentifiers({ values }: { values: Identifier[] }) {
  return <ViewList items={values.filter((value) => value.value).map((value, index) => <ViewIdentifier key={index} value={value} />)} />;
}

export function ViewContactPoints({ values }: { values: ContactPoint[] }) {
  return (
    <ViewList
      items={values
        .filter((value) => value.value)
        .map((value, index) => (
          <span key={index}>
            {value.value}
            {value.system || value.use ? <span className="ms-1.5 text-muted-foreground">{[value.system, value.use].filter(Boolean).join(" · ")}</span> : null}
          </span>
        ))}
    />
  );
}

/** An address on as many lines as it has parts. */
export function ViewAddress({ value }: { value: Address }) {
  const lines = [value.text || value.line, [value.city, value.district].filter(Boolean).join(", "), [value.state, value.postalCode].filter(Boolean).join(" "), value.country].filter(Boolean);
  if (lines.length === 0) return <NotRecorded />;
  return (
    <div>
      {lines.map((line, index) => (
        <div key={index} className="whitespace-pre-line">
          {line}
        </div>
      ))}
    </div>
  );
}

export function ViewAddresses({ values }: { values: Address[] }) {
  return <ViewList items={values.filter((value) => [value.text, value.line, value.city, value.state, value.postalCode, value.country].some(Boolean)).map((value, index) => <ViewAddress key={index} value={value} />)} />;
}

/** A person's name on one line. */
export function ViewHumanName({ value }: { value: HumanName }) {
  const text = value.text || [value.prefix, value.given, value.family, value.suffix].filter(Boolean).join(" ");
  if (!text) return <NotRecorded />;
  return <>{text}</>;
}

/** Weekly times: the days, then "all day" or from and to. Used by opening hours and availability. */
export function ViewWeeklyTimes({ rows }: { rows: { daysOfWeek: readonly string[]; allDay: boolean; startTime: string; endTime: string }[] }) {
  const tv = useTranslations("fhirForm.view");
  const days = useTranslations("fhirForm.days");
  const dayName = (day: string) => (["mon", "tue", "wed", "thu", "fri", "sat", "sun"].includes(day) ? days(day as "mon") : day);

  return (
    <ViewList
      items={rows
        .filter((row) => row.daysOfWeek.length > 0 || row.allDay || row.startTime || row.endTime)
        .map((row, index) => (
          <span key={index}>
            <span className="font-medium">{row.daysOfWeek.map(dayName).join(", ") || "—"}</span>
            <span className="ms-2 text-muted-foreground">{row.allDay ? tv("allDay") : [row.startTime, row.endTime].filter(Boolean).join(" – ")}</span>
          </span>
        ))}
    />
  );
}

/** Weekly times, and the dates when it is closed, with an exceptions note (HealthcareService, PractitionerRole). */
export function ViewAvailability({
  availableTimes,
  notAvailable,
  exceptions,
}: {
  availableTimes: { daysOfWeek: readonly string[]; allDay: boolean; startTime: string; endTime: string }[];
  notAvailable: { description: string; during: Period }[];
  exceptions: string;
}) {
  const t = useTranslations("fhirForm.availability");
  const tn = useTranslations("fhirForm.notAvailable");

  return (
    <div className="space-y-4">
      <ViewField label={t("title")} wide>
        <ViewWeeklyTimes rows={availableTimes} />
      </ViewField>
      <ViewField label={tn("title")} wide>
        <ViewList
          items={notAvailable
            .filter((row) => row.description || row.during.start || row.during.end)
            .map((row, index) => (
              <span key={index}>
                {row.description}
                <span className="ms-2 text-muted-foreground">
                  <ViewPeriod value={row.during} />
                </span>
              </span>
            ))}
        />
      </ViewField>
      <ViewField label={t("exceptions")} wide>
        {exceptions ? <span className="whitespace-pre-line">{exceptions}</span> : null}
      </ViewField>
    </div>
  );
}
