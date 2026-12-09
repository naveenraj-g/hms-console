"use client";

import { useState, type FormEvent } from "react";
import { PlusIcon, Trash2Icon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { ImagingStudy, ResultObservation } from "@/modules/shared/entities/diagnostics/fhir";
import { flagOf } from "@/modules/shared/entities/diagnostics/order";
import { TECHNIQUE, type FindingRow } from "../entities/bench";
import { MODALITY_NAMES, regionsFor } from "../entities/tests";

interface Row extends FindingRow {
  key: number;
}

/** The technique line to start from, taken from what the technologist recorded. */
const techniqueOf = (study: ImagingStudy | undefined) => {
  if (!study) return "";
  const modality = study.modality[0]?.code ?? "OT";
  const part = study.series?.[0]?.bodySite?.display ?? "";
  const bits = [`${MODALITY_NAMES[modality] ?? modality}${part ? ` ${part.toLowerCase()}` : ""}`];
  if (study.description?.includes("contrast given")) bits.push("with contrast");
  if (study.numberOfSeries) bits.push(`${study.numberOfSeries} series`);
  if (study.numberOfInstances) bits.push(`${study.numberOfInstances} images`);
  return bits.join(", ");
};

/**
 * The radiologist's reading of a scan: the technique and one line per part of the body, each marked abnormal or not.
 * The usual parts for what was scanned are listed already, so most of the work is typing what was seen. Parts left empty
 * stay out of the report. Each filled line becomes one Observation.
 */
export function ReadingForm({
  study,
  initial,
  onSave,
}: {
  study: ImagingStudy | undefined;
  /** What was written before, when changing it. */
  initial: ResultObservation[] | undefined;
  onSave: (technique: string, findings: FindingRow[]) => void;
}) {
  const t = useTranslations("laboratory.bench.reading");
  const [technique, setTechnique] = useState(() => initial?.find((result) => result.code.text === TECHNIQUE)?.valueString ?? techniqueOf(study));
  const [rows, setRows] = useState<Row[]>(() => {
    const written = (initial ?? []).filter((result) => result.code.text !== TECHNIQUE);
    const found = written.map((result, key) => ({ key, region: result.code.text ?? "", text: result.valueString ?? "", abnormal: flagOf(result) === "A" }));
    if (found.length > 0) return found;
    return regionsFor(study?.series?.[0]?.bodySite?.display ?? "").map((region, key) => ({ key, region, text: "", abnormal: false }));
  });
  const [next, setNext] = useState(rows.length);

  const set = (key: number, changes: Partial<FindingRow>) => setRows(rows.map((row) => (row.key === key ? { ...row, ...changes } : row)));
  const filled = rows.some((row) => row.text.trim());

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (filled) onSave(technique, rows);
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        {t("technique")}
        <Input value={technique} maxLength={300} placeholder={t("techniqueHint")} onChange={(event) => setTechnique(event.target.value)} className="font-normal" />
      </label>
      <ul className="flex flex-col gap-2">
        {rows.map((row) => (
          <li key={row.key} className="grid gap-2 rounded-lg border p-2 @min-[40rem]/bench:grid-cols-[11rem_minmax(0,1fr)_auto] @min-[40rem]/bench:items-start">
            <Input
              value={row.region}
              maxLength={60}
              aria-label={t("region")}
              placeholder={t("region")}
              onChange={(event) => set(row.key, { region: event.target.value })}
              className="font-medium"
            />
            <Textarea
              value={row.text}
              maxLength={1000}
              rows={2}
              aria-label={`${t("finding")}: ${row.region}`}
              placeholder={t("findingHint")}
              onChange={(event) => set(row.key, { text: event.target.value })}
            />
            <div className="flex items-center gap-1">
              <label className="flex items-center gap-2 py-2 text-sm">
                <Checkbox checked={row.abnormal} onCheckedChange={(checked) => set(row.key, { abnormal: Boolean(checked) })} />
                {t("abnormal")}
              </label>
              {/* At least one row stays, so there is always somewhere to write. */}
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={`${t("remove")}: ${row.region || t("finding")}`}
                disabled={rows.length === 1}
                onClick={() => setRows(rows.filter((other) => other.key !== row.key))}
              >
                <Trash2Icon aria-hidden="true" />
              </Button>
            </div>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => {
            setRows([...rows, { key: next, region: "", text: "", abnormal: false }]);
            setNext(next + 1);
          }}
        >
          <PlusIcon aria-hidden="true" />
          {t("add")}
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={() => setRows(rows.map((row) => (row.text.trim() || !row.region.trim() ? row : { ...row, text: t("normal") })))}>
          {t("markNormal")}
        </Button>
        <Button type="submit" disabled={!filled} className="ms-auto">
          {t("save")}
        </Button>
      </div>
    </form>
  );
}
