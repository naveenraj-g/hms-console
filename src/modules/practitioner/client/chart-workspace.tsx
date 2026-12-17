"use client";

import { useState, type ReactNode } from "react";
import { ArrowLeftIcon, CircleCheckIcon, PencilIcon, SparklesIcon, TriangleAlertIcon, XIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { statusTone } from "@/modules/shared/entities/status-tone";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/components/ui/toast";
import { Link, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { useDiagnosticsStore } from "@/modules/shared/client/diagnostics/store";
import { disciplineOf } from "@/modules/shared/entities/diagnostics/order";
import {
  NOTE_PARTS,
  buildCondition,
  buildFindings,
  buildHabits,
  buildMedicationRequest,
  buildNote,
  buildServiceRequest,
  buildVitals,
  certaintyOf,
  conditionInError,
  kindOf,
  noteToDraft,
  type Chart,
  type ObservationKind,
  type Period,
  type Stamp,
  type Visit,
} from "../entities/chart";
import { practitionerPaths } from "../entities/paths";
import { SCRIBE_NOTE, SCRIBE_PLAN } from "../entities/scribe";
import { useChartStore } from "./chart-store";
import { DiagnosisSection } from "./sections/diagnosis-section";
import { MedicationSection } from "./sections/medication-section";
import { NoteSection } from "./sections/note-section";
import { OrdersSection } from "./sections/orders-section";
import { ObservationsSection } from "./sections/observations-section";
import { ScribePanel } from "./scribe-panel";
import { useChartFormat } from "./use-chart-format";

/** The id and time of something recorded now, read from the clock when it is recorded. */
const newStamp = (visit: Visit, doctor: string): Stamp => ({ id: `demo-rec-${Date.now()}`, at: new Date().toISOString(), patient: visit.patient, encounterId: visit.id, doctor });

type Section = "note" | "observations" | "diagnosis" | "orders" | "medication";
const SECTIONS: Record<Visit["kind"], Section[]> = {
  outpatient: ["note", "observations", "diagnosis", "orders", "medication"],
  inpatient: ["orders", "medication"],
};

function Summary({ title, lines }: { title: string; lines: string[] }) {
  if (lines.length === 0) return null;
  return (
    <div className="flex flex-col gap-1">
      <h4 className="text-xs text-muted-foreground">{title}</h4>
      <ul className="flex flex-col gap-0.5 text-sm">
        {lines.map((line, index) => (
          <li key={index} className="break-words">
            {line}
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * One patient's encounter: what the doctor records, in tabs, and beside it everything recorded so far. Outpatient
 * visits take the whole record (note, observations, diagnosis, tests, medicines) and are then finished, after which they
 * are read only, as is an appointment whose day has not come. Inpatient encounters take tests and medicines.
 */
export function ChartWorkspace({ visit, doctor, period }: { visit: Visit; doctor: string; period: Period }) {
  const t = useTranslations("practitioner.chart");
  const format = useChartFormat();
  const router = useRouter();
  const stored = useChartStore((state) => state.charts[visit.id]);
  const save = useChartStore((state) => state.save);
  const place = useDiagnosticsStore((state) => state.place);
  const cancelOrder = useDiagnosticsStore((state) => state.cancel);
  const chart = stored ?? visit.chart;
  const outpatient = visit.kind === "outpatient";
  const upcoming = outpatient && period === "upcoming";
  const finished = chart.status === "finished";
  const readOnly = finished || upcoming;
  const list = outpatient ? { pathname: practitionerPaths.appointments, query: period === "today" ? {} : { when: period } } : practitionerPaths.inpatients;

  // Only what was typed here is kept as a draft; until then the saved note shows (it may load after the first paint).
  const [typed, setDraft] = useState<ReturnType<typeof noteToDraft> | null>(null);
  const draft = typed ?? noteToDraft(chart.note);
  const [finishing, setFinishing] = useState(false);
  // The AI scribe (a demo): offered on an empty outpatient visit, either that or typing everything.
  const [scribe, setScribe] = useState<"idle" | "listening">("idle");
  const [chose, setChose] = useState<"manual" | "scribe" | null>(null);
  const [reviewing, setReviewing] = useState(false);

  /** Recording anything means the visit has started. */
  const update = (change: Partial<Chart>) => save(visit.id, { ...chart, status: chart.status === "finished" ? "finished" : "in-progress", ...change });

  const diagnoses = chart.conditions.filter((item) => certaintyOf(item) !== "entered-in-error");
  const observed = chart.observations.filter((item) => item.status === "final");
  const linesOf = (kind: ObservationKind) => observed.filter((item) => kindOf(item) === kind).map(format.observation);
  const orders = chart.serviceRequests.filter((item) => item.status === "active");
  const medicines = chart.medicationRequests.filter((item) => item.status === "active");
  const noteWritten = NOTE_PARTS.some((part) => draft[part].trim());

  const blank = !chart.note && chart.observations.length + chart.conditions.length + chart.serviceRequests.length + chart.medicationRequests.length === 0;
  const offerScribe = outpatient && !readOnly && blank && chose === null;

  /** The scribe has heard the conversation: fill in every part of the record for the doctor to check. */
  const fillFromScribe = () => {
    const base = newStamp(visit, doctor);
    const stamp = (n: number): Stamp => ({ ...base, id: `${base.id}-${n}` });
    const plan = SCRIBE_PLAN;
    const requests = plan.orders.map((order, index) => buildServiceRequest(stamp(10 + index), order.item, order.priority, ""));
    const writtenNote = SCRIBE_NOTE;
    save(visit.id, {
      ...chart,
      status: "in-progress",
      note: buildNote(stamp(0), writtenNote, "in-progress"),
      observations: [...chart.observations, ...buildVitals(stamp(1), plan.vitals), ...buildFindings(stamp(1), plan.findings), ...buildHabits(stamp(1), plan.habits)],
      conditions: [...chart.conditions, ...plan.diagnoses.map((diagnosis, index) => buildCondition(stamp(20 + index), diagnosis.item, diagnosis.certainty))],
      serviceRequests: [...chart.serviceRequests, ...requests],
      medicationRequests: [...chart.medicationRequests, ...plan.medicines.map((rx, index) => buildMedicationRequest(stamp(30 + index), visit.kind, rx))],
    });
    // Tests and scans go to the laboratory's worklist, as when the doctor orders them by hand.
    const { id, name, gender, age } = visit.patient;
    requests.forEach((request, index) => {
      if (disciplineOf(plan.orders[index].item.category)) place({ request, patient: { id, name, gender, age }, source: visit.kind });
    });
    setDraft(null);
    setScribe("idle");
    setChose("scribe");
    setReviewing(true);
    toast.add({ type: "success", title: t("scribe.filledToast"), description: visit.patient.name });
  };

  const finish = () => {
    save(visit.id, { ...chart, status: "finished", note: noteWritten ? buildNote(newStamp(visit, doctor), draft, "completed") : chart.note });
    setFinishing(false);
    toast.add({ type: "success", title: t("finished"), description: visit.patient.name });
    router.push(practitionerPaths.appointments);
  };

  const sections: Record<Section, { count?: number; body: ReactNode }> = {
    note: {
      body: (
        <NoteSection
          note={chart.note}
          draft={draft}
          observed={[...linesOf("exam"), ...linesOf("vital-signs")]}
          readOnly={readOnly}
          onDraft={setDraft}
          onSave={() => {
            update({ note: buildNote(newStamp(visit, doctor), draft, "in-progress") });
            setDraft(null);
          }}
        />
      ),
    },
    observations: {
      count: observed.length,
      body: (
        <ObservationsSection
          observations={chart.observations}
          readOnly={readOnly}
          onVitals={(values) => update({ observations: [...chart.observations, ...buildVitals(newStamp(visit, doctor), values)] })}
          onFindings={(findings) => update({ observations: [...chart.observations, ...buildFindings(newStamp(visit, doctor), findings)] })}
          onHabits={(values) => update({ observations: [...chart.observations, ...buildHabits(newStamp(visit, doctor), values)] })}
          onMistake={(id) => update({ observations: chart.observations.map((item) => (item.id === id ? { ...item, status: "entered-in-error" as const } : item)) })}
        />
      ),
    },
    diagnosis: {
      count: diagnoses.length,
      body: (
        <DiagnosisSection
          conditions={chart.conditions}
          readOnly={readOnly}
          onAdd={(item, certainty) => update({ conditions: [...chart.conditions, buildCondition(newStamp(visit, doctor), item, certainty)] })}
          onMistake={(id) => update({ conditions: chart.conditions.map((item) => (item.id === id ? conditionInError(item) : item)) })}
        />
      ),
    },
    orders: {
      count: orders.length,
      body: (
        <OrdersSection
          orders={chart.serviceRequests}
          readOnly={readOnly}
          onAdd={(item, priority, note) => {
            const request = buildServiceRequest(newStamp(visit, doctor), item, priority, note);
            update({ serviceRequests: [...chart.serviceRequests, request] });
            // Tests and scans also go to the laboratory's worklist.
            const { id, name, gender, age } = visit.patient;
            if (disciplineOf(item.category)) place({ request, patient: { id, name, gender, age }, source: visit.kind });
          }}
          onCancel={(id) => {
            update({ serviceRequests: chart.serviceRequests.map((item) => (item.id === id ? { ...item, status: "revoked" as const } : item)) });
            cancelOrder(id);
          }}
        />
      ),
    },
    medication: {
      count: medicines.length,
      body: (
        <MedicationSection
          medications={chart.medicationRequests}
          allergies={visit.patient.allergies ?? []}
          withDuration={outpatient}
          readOnly={readOnly}
          onAdd={(rx) => update({ medicationRequests: [...chart.medicationRequests, buildMedicationRequest(newStamp(visit, doctor), visit.kind, rx)] })}
          onStop={(id) => update({ medicationRequests: chart.medicationRequests.map((item) => (item.id === id ? { ...item, status: "stopped" as const } : item)) })}
        />
      ),
    },
  };

  return (
    <div className="@container/chart flex flex-col gap-4">
      <header className="flex flex-wrap items-center gap-3 rounded-xl border bg-card px-3 py-2">
        <Link href={list} aria-label={t("back")} className={cn(buttonVariants({ variant: "ghost", size: "icon" }))}>
          <ArrowLeftIcon aria-hidden="true" />
        </Link>
        <Avatar className="size-9">
          <AvatarFallback className="bg-primary/10 font-semibold text-primary">{visit.patient.name.slice(0, 2).toUpperCase()}</AvatarFallback>
        </Avatar>
        <h1 className="text-lg font-semibold">{visit.patient.name}</h1>
        <p className="text-sm text-muted-foreground">
          {[format.patient(visit.patient), outpatient ? format.dateTime(visit.start) : `${visit.ward}, ${visit.bed}`, visit.reason].filter(Boolean).join(" · ")}
        </p>
        <div className="ms-auto flex flex-wrap items-center gap-2">
          {!visit.patient.allergies ? null : visit.patient.allergies.length > 0 ? (
            <Badge variant="destructive">
              <TriangleAlertIcon aria-hidden="true" />
              {visit.patient.allergies.join(", ")}
            </Badge>
          ) : (
            <Badge variant="success">{t("noAllergies")}</Badge>
          )}
          <Badge variant={statusTone(chart.status)}>{t(`status.${chart.status}`)}</Badge>
        </div>
      </header>

      {offerScribe ? (
        <section aria-label={t("scribe.choose.title")} className="flex flex-col gap-3 rounded-xl border border-primary/30 bg-primary/5 p-4">
          <div>
            <h2 className="font-semibold">{t("scribe.choose.title")}</h2>
            <p className="text-sm text-muted-foreground">{t("scribe.choose.description")}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="lg" onClick={() => { setChose("scribe"); setScribe("listening"); }}>
              <SparklesIcon aria-hidden="true" />
              {t("scribe.choose.start")}
            </Button>
            <Button type="button" size="lg" variant="outline" onClick={() => setChose("manual")}>
              <PencilIcon aria-hidden="true" />
              {t("scribe.choose.manual")}
            </Button>
          </div>
        </section>
      ) : null}

      {scribe === "listening" ? <ScribePanel patientName={visit.patient.name} onDone={fillFromScribe} /> : null}

      {reviewing && !readOnly ? (
        <div role="status" className="flex items-start gap-3 rounded-xl border border-primary/30 bg-primary/5 p-3 text-sm">
          <SparklesIcon className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
          <p className="min-w-0 flex-1">
            <span className="font-medium">{t("scribe.banner.title")}</span> {t("scribe.banner.description")}
          </p>
          <Button type="button" variant="ghost" size="icon-sm" aria-label={t("scribe.banner.dismiss")} onClick={() => setReviewing(false)}>
            <XIcon aria-hidden="true" />
          </Button>
        </div>
      ) : null}

      <div className={cn("grid items-start gap-4 @min-[48rem]/chart:grid-cols-[minmax(0,1fr)_18rem]", scribe === "listening" && "hidden")}>
        <Tabs defaultValue={SECTIONS[visit.kind][0]} className="min-w-0 rounded-xl border bg-card p-4">
          <TabsList className="max-w-full flex-wrap">
            {SECTIONS[visit.kind].map((section) => (
              <TabsTrigger key={section} value={section}>
                {t(`tabs.${section}`)}
                {sections[section].count ? <span className="text-xs text-muted-foreground">{sections[section].count}</span> : null}
              </TabsTrigger>
            ))}
          </TabsList>
          {SECTIONS[visit.kind].map((section) => (
            // Kept mounted: half-filled fields survive a look at another tab.
            <TabsContent key={section} value={section} keepMounted className="pt-3">
              {sections[section].body}
            </TabsContent>
          ))}
        </Tabs>

        <aside aria-label={t("summary")} className="flex min-w-0 flex-col gap-3 rounded-xl border bg-card p-4 @min-[48rem]/chart:sticky @min-[48rem]/chart:top-18">
          <h3 className="font-semibold">{t("summary")}</h3>
          <Summary title={t("vitals.title")} lines={linesOf("vital-signs")} />
          <Summary title={t("findings.title")} lines={linesOf("exam")} />
          <Summary title={t("habits.title")} lines={linesOf("social-history")} />
          <Summary title={t("tabs.diagnosis")} lines={diagnoses.map((item) => item.code.text ?? "")} />
          <Summary title={t("tabs.orders")} lines={orders.map((item) => item.code.text ?? "")} />
          <Summary title={t("tabs.medication")} lines={medicines.map((item) => item.medicationCodeableConcept.text ?? "")} />
          {observed.length + diagnoses.length + orders.length + medicines.length === 0 ? <p className="text-sm text-muted-foreground">{t("nothingYet")}</p> : null}
          {outpatient ? (
            upcoming ? (
              <p className="text-sm text-muted-foreground">{t("notYet")}</p>
            ) : finished ? (
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <CircleCheckIcon className="size-4" aria-hidden="true" />
                {t("closed")}
              </p>
            ) : (
              <Button type="button" size="lg" onClick={() => setFinishing(true)}>
                {t("finish.button")}
              </Button>
            )
          ) : null}
        </aside>
      </div>

      <Dialog open={finishing} onOpenChange={setFinishing}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("finish.title")}</DialogTitle>
            <DialogDescription>{t("finish.description")}</DialogDescription>
          </DialogHeader>
          {!noteWritten ? <p className="text-sm font-medium">{t("finish.noNote")}</p> : null}
          {diagnoses.length === 0 ? <p className="text-sm font-medium">{t("finish.noDiagnosis")}</p> : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setFinishing(false)}>
              {t("finish.back")}
            </Button>
            <Button type="button" onClick={finish}>
              {t("finish.button")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
