"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { Link } from "@/i18n/navigation";
import { useDateTime } from "@/modules/shared/client/datetime/use-date-time";
import { DateTimePicker } from "@/modules/shared/client/forms/date-time-picker";
import { ConceptPicker } from "@/modules/shared/client/terminology/concept-picker";
import type { ActionError } from "@/modules/shared/entities/errors";
import { humanizeCode } from "@/modules/shared/entities/humanize";
import { statusTone } from "@/modules/shared/entities/status-tone";
import { flagOf, rangeText, type LabSampleGuide } from "../entities/lab-template";
import { laboratoryPaths } from "../entities/paths";
import { MODALITIES, modalityFor, type LabWork, type RecordSampleInput, type RecordScanInput, type ReleaseReportInput, type SaveResultsInput } from "../entities/lab-work";
import { containerOf, testDefinition } from "../entities/tests";
import { ReportQuickViewMenu, ViewReportButton } from "./report-view";

type Result = { serverError?: ActionError; validationErrors?: unknown } | undefined;
export interface WorkActions {
  recordSample: (input: RecordSampleInput) => Promise<Result>;
  recordScan: (input: RecordScanInput) => Promise<Result>;
  saveResults: (input: SaveResultsInput) => Promise<Result>;
  releaseReport: (input: ReleaseReportInput) => Promise<Result>;
}

/** Runs an action, shows why it failed, and reads the page again when it worked. */
function useRun() {
  const errors = useTranslations("errors");
  const t = useTranslations("laboratory.work");
  const router = useRouter();
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, start] = useTransition();
  /** `saved` is the message shown when it worked, so the technician sees that the save happened. */
  const run = (call: () => Promise<Result>, saved: string, onDone?: () => void) =>
    start(async () => {
      const result = await call();
      const error = result?.serverError;
      if (error || result?.validationErrors) {
        const base = error ? (error.detail ?? errors(`codes.${error.code}`)) : t("failed");
        setProblem(error?.reference ? `${base} (${errors("form.reference", { reference: error.reference })})` : base);
        return;
      }
      setProblem(null);
      toast.add({ type: "success", title: saved });
      onDone?.();
      router.refresh();
    });
  return { run, busy, problem, saving: t("saving"), saved: (key: "sample" | "scan" | "results" | "findings" | "preliminary" | "final") => t(`saved.${key}`) };
}

const Problem = ({ text }: { text: string | null }) =>
  text ? (
    <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
      {text}
    </p>
  ) : null;

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-xl border bg-card p-5">
      <h2 className="text-base font-semibold">{title}</h2>
      {children}
    </section>
  );
}

/** What the clinic's definition says about this sample: tube, volume, preparation, handling and reasons to reject. */
function SampleGuide({ guide, usage }: { guide: LabSampleGuide; usage: string }) {
  const t = useTranslations("laboratory.work.sample.guide");
  const row = (label: string, body: React.ReactNode) => (
    <div className="grid gap-0.5 sm:grid-cols-[9rem_1fr] sm:gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-words">{body}</dd>
    </div>
  );
  const list = (items: string[]) => (
    <ul className="list-disc ps-4">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
  return (
    <section aria-label={t("title")} className="rounded-lg border bg-muted/30 p-3">
      <h3 className="mb-2 text-sm font-medium">{t("title")}</h3>
      <dl className="flex flex-col gap-1.5 text-sm">
        {guide.container ? row(t("container"), guide.container) : null}
        {guide.volume ? row(t("volume"), [guide.volume, guide.minimum ? `${t("minimum")} ${guide.minimum}` : ""].filter(Boolean).join(" · ")) : null}
        {usage ? row(t("usage"), usage) : null}
        {guide.timing ? row(t("timing"), guide.timing) : null}
        {guide.preparation.length > 0 ? row(t("preparation"), list(guide.preparation)) : null}
        {guide.handling.length > 0 ? row(t("handling"), list(guide.handling)) : null}
        {guide.rejection.length > 0 ? row(t("rejection"), list(guide.rejection)) : null}
      </dl>
    </section>
  );
}

function SampleSection({ work, actions }: { work: LabWork; actions: WorkActions }) {
  const t = useTranslations("laboratory.work.sample");
  const clock = useDateTime();
  const { run, busy, problem, saving, saved } = useRun();
  // The kind of sample the definition asks for is filled in; the technician can change it.
  const [type, setType] = useState(work.guide?.sampleType ?? "");
  const [collectedAt, setCollectedAt] = useState("");
  const [note, setNote] = useState("");
  // Volume, tube and method start as the definition says; the technician changes them to what was really done.
  const [volume, setVolume] = useState(work.guide?.volumeMl ?? "");
  const [container, setContainer] = useState(work.guide?.container ?? "");
  const [method, setMethod] = useState(work.guide?.method ?? "");
  const { sample, order } = work;

  if (sample)
    return (
      <Section title={t("title")}>
        <p className="text-sm">
          {t("taken", { type: sample.type, time: clock.dateTime(sample.collectedAt), name: sample.by || "-" })}
        </p>
        {sample.note ? <p className="text-sm text-muted-foreground">{sample.note}</p> : null}
      </Section>
    );

  if (order.response?.status !== "accepted") return <Section title={t("title")}><p className="text-sm text-muted-foreground">{t("acceptFirst")}</p></Section>;

  return (
    <Section title={t("title")}>
      {work.guide ? (
        <SampleGuide guide={work.guide} usage={work.definition?.usage ?? ""} />
      ) : (
        <p className="text-sm text-muted-foreground">{t("hint", { container: containerOf(testDefinition(order.test).specimen) })}</p>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium">{t("type")}</label>
          <ConceptPicker resource="Specimen" field="type" selected={type ? { code: type, display: type } : undefined} onPick={(concept) => setType(concept?.display ?? "")} />
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium">{t("collectedAt")}</label>
          <DateTimePicker value={collectedAt} onChange={setCollectedAt} placeholder={t("now")} />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="sample-volume" className="text-sm font-medium">{t("volume")}</label>
          <span className="flex items-center gap-2">
            <Input id="sample-volume" className="w-28" inputMode="decimal" value={volume} onChange={(event) => setVolume(event.target.value)} />
            <span className="text-sm text-muted-foreground">mL</span>
          </span>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="sample-method" className="text-sm font-medium">{t("method")}</label>
          <Input id="sample-method" maxLength={100} value={method} onChange={(event) => setMethod(event.target.value)} />
        </div>
        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <label htmlFor="sample-container" className="text-sm font-medium">{t("container")}</label>
          <Input id="sample-container" maxLength={200} value={container} onChange={(event) => setContainer(event.target.value)} />
        </div>
        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <label htmlFor="sample-note" className="text-sm font-medium">{t("note")}</label>
          <Textarea id="sample-note" rows={2} maxLength={300} value={note} onChange={(event) => setNote(event.target.value)} />
        </div>
      </div>
      <Problem text={problem} />
      <div>
        <Button type="button" disabled={busy || !type} onClick={() => run(() => actions.recordSample({ orderId: order.id, type, collectedAt, note, volume, container, method }), saved("sample"))}>
          {busy ? saving : t("save")}
        </Button>
      </div>
    </Section>
  );
}

function ScanSection({ work, actions }: { work: LabWork; actions: WorkActions }) {
  const t = useTranslations("laboratory.work.scan");
  const clock = useDateTime();
  const { run, busy, problem, saving, saved } = useRun();
  const { scan, order } = work;
  // The modality follows from the test's name and the body part starts as the test's name; the technician changes them.
  const [modality, setModality] = useState<RecordScanInput["modality"]>(() => modalityFor(order.test));
  const [bodyPart, setBodyPart] = useState(order.test);
  const [startedAt, setStartedAt] = useState("");
  const [contrast, setContrast] = useState("");
  const [note, setNote] = useState("");

  if (scan)
    return (
      <Section title={t("title")}>
        <p className="text-sm">{t("done", { modality: scan.modality, part: scan.bodyPart, time: clock.dateTime(scan.startedAt) })}</p>
        {scan.contrast ? <p className="text-sm text-muted-foreground">{t("contrastLine", { contrast: scan.contrast })}</p> : null}
        {scan.note ? <p className="text-sm text-muted-foreground">{scan.note}</p> : null}
      </Section>
    );

  if (order.response?.status !== "accepted") return <Section title={t("title")}><p className="text-sm text-muted-foreground">{t("acceptFirst")}</p></Section>;

  return (
    <Section title={t("title")}>
      {work.definition?.usage ? (
        <section aria-label={t("prepare")} className="rounded-lg border bg-muted/30 p-3 text-sm">
          <h3 className="mb-1 text-sm font-medium">{t("prepare")}</h3>
          <p>{work.definition.usage.replace(/^No sample\.\s*/i, "")}</p>
        </section>
      ) : null}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="scan-modality" className="text-sm font-medium">{t("modality")}</label>
          <NativeSelect id="scan-modality" value={modality} onChange={(event) => setModality(event.target.value as RecordScanInput["modality"])}>
            {MODALITIES.map((item) => (
              <NativeSelectOption key={item.code} value={item.code}>
                {item.name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium">{t("startedAt")}</label>
          <DateTimePicker value={startedAt} onChange={setStartedAt} placeholder={t("now")} />
        </div>
        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <label htmlFor="scan-part" className="text-sm font-medium">{t("bodyPart")}</label>
          <Input id="scan-part" maxLength={100} value={bodyPart} onChange={(event) => setBodyPart(event.target.value)} />
        </div>
        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <label htmlFor="scan-contrast" className="text-sm font-medium">{t("contrast")}</label>
          <Input id="scan-contrast" maxLength={200} value={contrast} placeholder={t("contrastHint")} onChange={(event) => setContrast(event.target.value)} />
        </div>
        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <label htmlFor="scan-note" className="text-sm font-medium">{t("note")}</label>
          <Textarea id="scan-note" rows={2} maxLength={300} value={note} onChange={(event) => setNote(event.target.value)} />
        </div>
      </div>
      <Problem text={problem} />
      <div>
        <Button type="button" disabled={busy || !bodyPart.trim()} onClick={() => run(() => actions.recordScan({ orderId: order.id, modality, bodyPart, startedAt, contrast, note }), saved("scan"))}>
          {busy ? saving : t("save")}
        </Button>
      </div>
    </Section>
  );
}

function ResultsSection({ work, actions }: { work: LabWork; actions: WorkActions }) {
  const t = useTranslations("laboratory.work.results");
  const radiology = work.discipline === "radiology";
  const { run, busy, problem, saving, saved: savedText } = useRun();
  const analytes = work.analytes;
  // A scan's written sections (no numbers, no ranges) are laid out one under another, not as a table.
  const stacked = radiology && analytes.every((analyte) => analyte.kind === "text");
  const locked = work.report?.status === "final" || work.order.completed;
  const saved = new Map(work.results.map((item) => [item.analyte, item.value]));
  const [values, setValues] = useState<Record<string, string>>(() => Object.fromEntries(analytes.map((analyte) => [analyte.name, saved.get(analyte.name) ?? ""])));
  const [remark, setRemark] = useState(work.remark);
  const gender = work.order.patient.gender === "female" ? "female" : "male";

  if (radiology ? !work.scan : !work.sample) return <Section title={radiology ? t("findingsTitle") : t("title")}><p className="text-sm text-muted-foreground">{radiology ? t("needScan") : t("needSample")}</p></Section>;

  return (
    <Section title={radiology ? t("findingsTitle") : t("title")}>
      {stacked ? (
        <div className="flex flex-col gap-4">
          {analytes.map((analyte) => (
            <div key={analyte.name} className="flex flex-col gap-1.5">
              <label htmlFor={`finding-${analyte.name}`} className="text-sm font-medium">
                {analyte.name}
              </label>
              <Textarea id={`finding-${analyte.name}`} rows={analyte.name === "Findings" ? 8 : 3} value={values[analyte.name] ?? ""} disabled={locked} onChange={(event) => setValues({ ...values, [analyte.name]: event.target.value })} />
            </div>
          ))}
        </div>
      ) : (
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-muted-foreground">
              <th className="py-1 pr-3 font-medium">{t("analyte")}</th>
              <th className="py-1 pr-3 font-medium">{t("value")}</th>
              <th className="py-1 pr-3 font-medium">{t("range")}</th>
              <th className="py-1 font-medium">{t("flag.title")}</th>
            </tr>
          </thead>
          <tbody>
            {analytes.map((analyte) => {
              const typed = values[analyte.name] ?? "";
              const flag = flagOf(analyte, gender, typed.trim());
              return (
                <tr key={analyte.name} className="border-t">
                  <td className="py-2 pr-3">{analyte.name}</td>
                  <td className="py-2 pr-3">
                    <span className="flex items-center gap-2">
                      {analyte.kind === "choice" ? (
                        <NativeSelect aria-label={analyte.name} className="w-36" value={typed} disabled={locked} onChange={(event) => setValues({ ...values, [analyte.name]: event.target.value })}>
                          <NativeSelectOption value="">{t("choose")}</NativeSelectOption>
                          {analyte.choices.map((choice) => (
                            <NativeSelectOption key={choice} value={choice}>
                              {choice}
                            </NativeSelectOption>
                          ))}
                        </NativeSelect>
                      ) : radiology && analyte.kind === "text" ? (
                        <Textarea aria-label={analyte.name} className="min-w-72" rows={5} value={typed} disabled={locked} onChange={(event) => setValues({ ...values, [analyte.name]: event.target.value })} />
                      ) : (
                        <Input aria-label={analyte.name} className="w-36" value={typed} disabled={locked} inputMode={analyte.kind === "number" ? "decimal" : "text"} onChange={(event) => setValues({ ...values, [analyte.name]: event.target.value })} />
                      )}
                      {analyte.unit ? <span className="text-muted-foreground">{analyte.unit}</span> : null}
                    </span>
                  </td>
                  <td className="py-2 pr-3 text-muted-foreground">{rangeText(analyte, gender) || "-"}</td>
                  <td className="py-2">{flag ? <Badge variant="destructive">{t(`flag.${flag}`)}</Badge> : null}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      )}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="result-remark" className="text-sm font-medium">{t("remark")}</label>
        <Textarea id="result-remark" rows={2} maxLength={500} value={remark} disabled={locked} onChange={(event) => setRemark(event.target.value)} />
      </div>
      <Problem text={problem} />
      {locked ? (
        <p className="text-sm text-muted-foreground">{t("locked")}</p>
      ) : (
        <div>
          <Button type="button" disabled={busy || Object.values(values).every((typed) => !typed.trim())} onClick={() => run(() => actions.saveResults({ orderId: work.order.id, values, remark }), savedText(radiology ? "findings" : "results"))}>
            {busy ? saving : radiology ? t("saveFindings") : t("save")}
          </Button>
        </div>
      )}
    </Section>
  );
}

function ReportSection({ work, actions }: { work: LabWork; actions: WorkActions }) {
  const t = useTranslations("laboratory.work.report");
  const radiology = work.discipline === "radiology";
  const clock = useDateTime();
  const { run, busy, problem, saving, saved } = useRun();
  const [conclusion, setConclusion] = useState(work.report?.conclusion ?? "");
  const { report } = work;

  if (work.results.length === 0) return <Section title={t("title")}><p className="text-sm text-muted-foreground">{radiology ? t("needFindings") : t("needResults")}</p></Section>;

  if (report?.status === "final")
    return (
      <Section title={t("title")}>
        <div className="flex items-center gap-2">
          <Badge variant={statusTone("final")}>{humanizeCode("final")}</Badge>
          <span className="text-sm text-muted-foreground">{t("released", { time: clock.dateTime(report.issuedAt), name: report.by || "-" })}</span>
        </div>
        {report.conclusion ? <p className="whitespace-pre-wrap text-sm">{report.conclusion}</p> : null}
        <div className="flex items-center gap-2">
          <ViewReportButton orderId={work.order.id} test={work.order.test} size="default" />
          <ReportQuickViewMenu orderId={work.order.id} test={work.order.test} />
        </div>
      </Section>
    );

  return (
    <Section title={t("title")}>
      {report ? (
        <div className="flex items-center gap-2">
          <Badge variant={statusTone("preliminary")}>{humanizeCode("preliminary")}</Badge>
          <span className="text-sm text-muted-foreground">{t("released", { time: clock.dateTime(report.issuedAt), name: report.by || "-" })}</span>
        </div>
      ) : null}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="report-conclusion" className="text-sm font-medium">{radiology ? t("impression") : t("conclusion")}</label>
        <Textarea id="report-conclusion" rows={3} maxLength={2000} value={conclusion} onChange={(event) => setConclusion(event.target.value)} />
      </div>
      <Problem text={problem} />
      <div className="flex flex-wrap gap-2">
        <Button type="button" disabled={busy} onClick={() => run(() => actions.releaseReport({ orderId: work.order.id, conclusion, final: true }), saved("final"))}>
          {busy ? saving : t("final")}
        </Button>
        {!report ? (
          <Button type="button" variant="outline" disabled={busy} onClick={() => run(() => actions.releaseReport({ orderId: work.order.id, conclusion, final: false }), saved("preliminary"))}>
            {busy ? saving : t("preliminary")}
          </Button>
        ) : null}
      </div>
      <p className="text-xs text-muted-foreground">{t("finalNote")}</p>
    </Section>
  );
}

/** One accepted order: the sample (pathology) or scan (radiology), the values and the report, one after the other. */
export function OrderWorkspace({ work, actions }: { work: LabWork; actions: WorkActions }) {
  const t = useTranslations("laboratory.work");
  const clock = useDateTime();
  const { order } = work;
  return (
    <div className="flex flex-col gap-4">
      <Link href={laboratoryPaths.patient(work.discipline, order.patient.id)} className="text-sm text-muted-foreground hover:underline">
        {t("back")}
      </Link>
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">{order.test}</h1>
        <p className="text-sm text-muted-foreground">
          {[order.patient.name, order.patient.identifier, order.doctor ? t("orderedBy", { name: order.doctor }) : "", clock.shortDateTime(order.orderedAt)].filter(Boolean).join(" · ")}
        </p>
        {order.reason ? <p className="text-sm">{t("reason", { reason: order.reason })}</p> : null}
        {order.instruction ? <p className="text-sm text-muted-foreground">{order.instruction}</p> : null}
      </header>
      {work.discipline === "radiology" ? <ScanSection work={work} actions={actions} /> : <SampleSection work={work} actions={actions} />}
      <ResultsSection work={work} actions={actions} />
      <ReportSection work={work} actions={actions} />
    </div>
  );
}
