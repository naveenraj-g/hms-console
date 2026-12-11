"use client";

import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { statusTone } from "@/modules/shared/entities/status-tone";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { ResultTable } from "@/modules/shared/client/diagnostics/result-table";
import type { SpecimenType } from "../entities/tests";
import { testName, type LabOrder, type ReleasedReport, type Work } from "@/modules/shared/entities/diagnostics/order";
import { flagFor, rangeFor } from "../entities/bench";
import type { FindingRow, RejectionReason, SampleInput, ScanInput } from "../entities/bench";
import { testDefinition } from "../entities/tests";
import { SampleForm, ScanForm } from "./collection-forms";
import { AcceptBar, RejectSample } from "./order-steps";
import { ReadingForm } from "./reading-form";
import { stageOf, useLabFormat } from "./use-lab";

/** The result fields of a laboratory test. A value outside its range is marked while it is typed. */
function ValueForm({
  order,
  initial,
  initialRemark,
  initialAnalyser,
  onSave,
}: {
  order: LabOrder;
  initial: Record<string, string>;
  initialRemark: string;
  initialAnalyser: string;
  onSave: (values: Record<string, string>, remark: string, analyser: string) => void;
}) {
  const t = useTranslations("laboratory.bench");
  const td = useTranslations("diagnostics");
  const [values, setValues] = useState(initial);
  const [remark, setRemark] = useState(initialRemark);
  const [analyser, setAnalyser] = useState(initialAnalyser);
  const { analytes } = testDefinition(testName(order));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSave(values, remark, analyser);
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <ul className="divide-y rounded-lg border">
        {analytes.map((analyte) => {
          const value = values[analyte.name] ?? "";
          const range = rangeFor(analyte, order.patient.gender);
          const flag = flagFor(analyte, order.patient.gender, value);
          const set = (next: string) => setValues({ ...values, [analyte.name]: next });
          const label = analyte.name === "Result" ? t("result") : analyte.name;
          return (
            <li key={analyte.name}>
              <label className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-1.5">
                <span className="min-w-40 flex-1 font-medium">{label}</span>
                {analyte.choices ? (
                  <NativeSelect required value={value} onChange={(event) => set(event.target.value)} aria-invalid={flag !== null}>
                    <NativeSelectOption value="">{t("choose")}</NativeSelectOption>
                    {analyte.choices.map((choice) => (
                      <NativeSelectOption key={choice} value={choice}>
                        {choice}
                      </NativeSelectOption>
                    ))}
                  </NativeSelect>
                ) : analyte.unit ? (
                  <Input
                    required
                    type="number"
                    step="any"
                    min="0"
                    inputMode="decimal"
                    value={value}
                    onChange={(event) => set(event.target.value)}
                    className={cn("w-28 tabular-nums", flag && "border-destructive text-destructive")}
                  />
                ) : (
                  <Input required value={value} maxLength={200} onChange={(event) => set(event.target.value)} className="w-64 max-w-full" />
                )}
                <span className="w-16 text-xs text-muted-foreground">{analyte.unit}</span>
                <span className="w-24 text-xs text-muted-foreground tabular-nums">{range ? `${range[0]} - ${range[1]}` : ""}</span>
                {/* The width is kept so the row does not jump when a flag appears. */}
                <span className="w-20 text-end">{flag ? <Badge variant="danger">{td(`flag.${flag}`)}</Badge> : null}</span>
              </label>
            </li>
          );
        })}
      </ul>
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        {t("analyser")}
        <Input value={analyser} maxLength={80} placeholder={t("analyserHint")} onChange={(event) => setAnalyser(event.target.value)} className="font-normal" />
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        {t("remark")}
        <Textarea value={remark} maxLength={500} rows={2} placeholder={t("remarkHint")} onChange={(event) => setRemark(event.target.value)} className="font-normal" />
      </label>
      <Button type="submit" className="self-end">
        {t("saveResults")}
      </Button>
    </form>
  );
}

/**
 * One ordered test and its next step: wait for the sample or do the scan, then enter the results, which can be changed
 * until the report is released.
 */
export function TestCard({
  order,
  work,
  operator,
  sameKind,
  onCollect,
  onAccept,
  onDecline,
  onScan,
  onValues,
  onFindings,
  onReject,
  priors,
  onOpenPrior,
}: {
  order: LabOrder;
  work: Work | undefined;
  operator: string;
  /** The patient's other tests that wait for the same kind of sample. */
  sameKind: LabOrder[];
  onCollect: (input: SampleInput, orderIds: string[]) => void;
  onAccept: (owner: string) => void;
  onDecline: (owner: string, reason: string) => void;
  onScan: (input: ScanInput) => void;
  onValues: (values: Record<string, string>, remark: string, analyser: string) => void;
  onFindings: (technique: string, findings: FindingRow[]) => void;
  /** Absent when the sample cannot be rejected any more. */
  onReject?: (reason: RejectionReason) => void;
  /** Earlier released reports of this patient at this desk, to compare with. */
  priors: ReleasedReport[];
  onOpenPrior: (report: ReleasedReport) => void;
}) {
  const t = useTranslations("laboratory.bench");
  const tw = useTranslations("laboratory.worklist");
  const format = useLabFormat();
  const [changing, setChanging] = useState(false);
  const radiology = order.request.category[0]?.text === "imaging";
  const stage = stageOf(work);
  const { priority, note, requester, authoredOn } = order.request;
  const rejected = work?.rejected?.length ?? 0;
  const sample = work?.specimen;
  const study = work?.study;

  const initial = Object.fromEntries((work?.results ?? []).map((result) => [result.code.text ?? "", String(result.valueQuantity?.value ?? result.valueString ?? "")]));

  return (
    <section aria-label={testName(order)} className="flex flex-col gap-3 rounded-xl border bg-card p-4">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="font-semibold">{testName(order)}</h2>
        {priority !== "routine" ? <Badge variant={statusTone(priority)}>{tw(`priority.${priority}`)}</Badge> : null}
        <Badge variant={statusTone(stage === "ordered" ? "pending" : stage)} className="ms-auto">
          {t(
            `stage.${stage === "performed" ? (radiology ? "scanned" : "collected") : stage === "ordered" ? "toAccept" : stage === "accepted" ? (radiology ? "toScan" : "toCollect") : "resulted"}`,
          )}
        </Badge>
      </div>
      <p className="text-xs text-muted-foreground">{[requester.display, format.dateTime(authoredOn)].join(" · ")}</p>
      {work?.task ? <p className="text-xs text-muted-foreground">{t("accept.by", { name: work.task.owner.display, when: format.dateTime(work.task.authoredOn) })}</p> : null}
      {sample ? (
        <p className="flex flex-wrap gap-x-2 rounded-md bg-muted px-3 py-1.5 text-xs">
          <span className="font-medium">{sample.accessionIdentifier.value}</span>
          {[
            t(`specimen.${sample.type.text as SpecimenType}`),
            sample.collection.quantity ? `${sample.collection.quantity.value} mL` : null,
            t("sample.collectedBy", {
              name: sample.collection.collector?.display ?? "-",
              when: format.dateTime(sample.collection.collectedDateTime),
            }),
          ]
            .filter(Boolean)
            .map((part) => (
              <span key={part} className="text-muted-foreground">
                {part}
              </span>
            ))}
        </p>
      ) : null}
      {study ? (
        <p className="flex flex-wrap gap-x-2 rounded-md bg-muted px-3 py-1.5 text-xs">
          <span className="font-medium">{study.identifier[0]?.value}</span>
          {[
            study.modality[0] ? t(`scan.modalities.${study.modality[0].code as "US"}`) : null,
            study.series?.[0]?.bodySite?.display,
            study.numberOfInstances
              ? t("scan.counts", {
                  series: study.numberOfSeries ?? 1,
                  images: study.numberOfInstances,
                })
              : null,
            t("scan.doneBy", {
              name: study.series?.[0]?.performer?.[0]?.actor.display ?? "-",
              when: format.dateTime(study.started),
            }),
          ]
            .filter(Boolean)
            .map((part) => (
              <span key={part} className="text-muted-foreground">
                {part}
              </span>
            ))}
        </p>
      ) : null}
      {note?.[0] ? (
        <p className="rounded-md bg-muted px-3 py-1.5 text-sm">
          <span className="font-medium">{t(radiology ? "reading.clinicalQuestion" : "doctorNote")}: </span>
          {note[0].text}
        </p>
      ) : null}
      {rejected && stage === "accepted" ? (
        <p className="text-sm font-medium text-destructive">
          {t("rejected")}
          {work?.rejected?.at(-1)?.condition?.[0]?.text ? ` (${work.rejected.at(-1)!.condition![0].text})` : ""}
        </p>
      ) : null}

      {stage === "ordered" ? <AcceptBar operator={operator} onAccept={onAccept} onDecline={onDecline} /> : null}

      {stage === "accepted" && radiology ? <ScanForm order={order} operator={operator} onSave={onScan} /> : null}
      {stage === "accepted" && !radiology ? <SampleForm order={order} type={testDefinition(testName(order)).specimen} sameKind={sameKind} operator={operator} onSave={onCollect} /> : null}

      {radiology && stage === "performed" && priors.length > 0 ? (
        <details className="rounded-lg border px-3 py-2 text-sm">
          <summary className="cursor-pointer font-medium">{t("reading.priors", { count: priors.length })}</summary>
          <ul className="mt-2 divide-y">
            {priors.map((prior) => (
              <li key={prior.report.id} className="flex items-start gap-3 py-2">
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="font-medium">
                    {prior.report.code.text} · {format.dateTime(prior.report.issued)}
                  </span>
                  <span className="line-clamp-2 text-muted-foreground">{prior.report.conclusion}</span>
                </span>
                <Button type="button" variant="ghost" size="sm" onClick={() => onOpenPrior(prior)}>
                  {t("viewReport")}
                </Button>
              </li>
            ))}
          </ul>
        </details>
      ) : null}

      {stage === "performed" || changing ? (
        radiology ? (
          <ReadingForm
            study={study}
            initial={work?.results}
            onSave={(technique, findings) => {
              onFindings(technique, findings);
              setChanging(false);
            }}
          />
        ) : (
          <ValueForm
            order={order}
            initial={initial}
            initialRemark={work?.results?.[0]?.note?.[0]?.text ?? ""}
            initialAnalyser={work?.results?.[0]?.device?.display ?? ""}
            onSave={(values, remark, analyser) => {
              onValues(values, remark, analyser);
              setChanging(false);
            }}
          />
        )
      ) : null}

      {stage === "resulted" && !changing && work?.results ? (
        <div className="flex flex-col gap-2 text-sm">
          <ResultTable results={work.results} />
          <Button type="button" variant="ghost" size="sm" className="self-end" onClick={() => setChanging(true)}>
            {t("change")}
          </Button>
        </div>
      ) : null}

      {stage === "performed" && onReject ? <RejectSample onReject={onReject} /> : null}
    </section>
  );
}
