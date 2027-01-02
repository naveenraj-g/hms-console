"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { ArrowLeftIcon, BedDoubleIcon, CircleCheckIcon, PencilIcon, PenLineIcon, SparklesIcon, TriangleAlertIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/components/ui/toast";
import { Link, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { humanizeCode } from "@/modules/shared/entities/humanize";
import { statusTone } from "@/modules/shared/entities/status-tone";
import { NOTE_KINDS, soapIsEmpty, type ItemData, type Note, type NoteItem, type NoteKind, type Soap } from "../../entities/note";
import { applyAllParts, applyPart, type SoapPartId } from "../../entities/soap-parts";
import type { Period, Visit } from "../../entities/chart";
import { practitionerPaths } from "../../entities/paths";
import { pageKindForTab, type HandwrittenPrescription, type PageKind } from "../../entities/handwriting";
import { HandwritingPad } from "../handwriting/handwriting-pad";
import { HandwrittenTab } from "../handwriting/handwritten-tab";
import { useChartFormat } from "../use-chart-format";
import { AcceptDialog } from "./accept-dialog";
import type { ConsultationActions } from "./actions";
import { ConversationDialog } from "./conversation-dialog";
import { AdmissionDialog, type AdmissionAction } from "@/modules/shared/client/admission/admission-dialog";
import { VitalsSummary } from "@/modules/shared/client/vitals/vitals-summary";
import type { Lifestyle } from "@/modules/shared/entities/lifestyle";
import { latestReading, type Vitals } from "@/modules/shared/entities/vitals";
import { currentChartDay } from "@/modules/shared/entities/stay-chart";
import { ItemsTab } from "./items-tab";
import { ScribeSession } from "./scribe-session";
import { SoapEditor } from "./soap-editor";
import { SuggestionsPanel } from "./suggestions-panel";
import { IntakePanel } from "./intake-panel";
import { NursingPanel } from "./nursing-panel";
import { useStayMedicines, useStayNursing } from "./use-stay-nursing";
import { useActionText } from "./use-action-text";
import { useDraftAutosave } from "./use-draft-autosave";
import type { Turn } from "./pcm";

type Phase = "start" | "record" | "work";

/** The doctor only asks: the coordinator admits the patient when they arrive. */
const ADMIT_MODES = ["planned"] as const;

const initialPhase = (note: Note | null): Phase => (note === null ? "start" : note.status === "waiting_for_ai" && note.latestTranscriptId === null ? "record" : "work");

/**
 * One outpatient consultation, end to end. The doctor either lets the AI scribe listen or writes everything; either way
 * the AI only suggests (beside the note) and the doctor chooses what goes in. The note is a draft on the HMS server
 * until "Save to patient record" writes it to FHIR as a SOAP note with the entries it lists.
 */
export function ConsultationWorkspace({
  visit,
  appointmentId,
  period,
  initialNote,
  vitals,
  lifestyle,
  actions,
  admitAction,
  openAdmission,
  stay,
}: {
  visit: Visit;
  appointmentId: string;
  period: Period;
  initialNote: Note | null;
  /** What the nurse recorded for the visit; null when it could not be read. */
  vitals: Vitals | null;
  /** The habits the nurse recorded for the visit; null when they could not be read. */
  lifestyle: Lifestyle | null;
  actions: ConsultationActions;
  /** Asks for the patient to be admitted (a planned inpatient encounter); passed in by the page. */
  admitAction: AdmissionAction;
  /** The patient's inpatient stay that is open now: asked for, or in the hospital (null: none, so the doctor may ask). */
  openAdmission: { status: "planned" | "in-progress" } | null;
  /**
   * Set when this is the note of an INPATIENT STAY (the inpatient Encounter) and not of an appointment: no AI scribe, no
   * admission button, no visit to close. `readOnly` is a stay that is over (finished or cancelled): what was written can
   * be read, nothing can be changed.
   */
  stay?: { id: string; status: string; readOnly: boolean; /** When the stay began (ISO): the nurses' chart starts that day. */ start: string };
}) {
  const t = useTranslations("practitioner.consultation");
  const chart = useTranslations("practitioner.chart");
  const format = useChartFormat();
  const router = useRouter();
  const failed = useActionText();

  const latest = vitals ? latestReading(vitals) : null;
  const intakeCount = (vitals?.readings.length ?? 0) + (lifestyle?.entries.length ?? 0);
  const [note, setNote] = useState<Note | null>(initialNote);
  const [soap, setSoap] = useState<Soap>(initialNote?.draft.soap ?? emptyDraft());
  const [phase, setPhase] = useState<Phase>(() => initialPhase(initialNote));
  const [starting, setStarting] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [reading, setReading] = useState(false);
  const [working, setWorking] = useState(false);
  const [accepting, setAccepting] = useState(false);
  const [acceptOpen, setAcceptOpen] = useState(false);
  const [admitOpen, setAdmitOpen] = useState(false);
  const [admitted, setAdmitted] = useState(false);
  const [acceptError, setAcceptError] = useState<string | null>(null);
  const [acceptKey, setAcceptKey] = useState("");
  const [tab, setTab] = useState<string>(stay ? "observation" : "note");
  // The pages written by hand for this visit: kept on this screen only for now (not saved to the record yet). `pad` is the writing page when it is open.
  const [pages, setPages] = useState<HandwrittenPrescription[]>([]);
  const [pad, setPad] = useState<{ initial: HandwrittenPrescription | null; kind: PageKind } | null>(null);

  // The nurses' records of a stay, read only: today's rounds (their count is on the Nursing tab) and the stay's medicines (doses under each one).
  const [chartToday] = useState(() => currentChartDay());
  const nursing = useStayNursing(stay?.id ?? null, chartToday);
  const stayMedicines = useStayMedicines(stay?.id ?? null, chartToday);

  const autosave = useDraftAutosave({ noteId: note?.id ?? null, soap, version: initialNote?.draft.version ?? 0, save: actions.saveDraft });

  const upcoming = period === "upcoming";
  const readOnly = stay?.readOnly ?? false;
  const confirmed = useMemo(() => (note?.items ?? []).filter((item) => item.state === "confirmed"), [note]);
  const countOf = (kind: NoteKind) => confirmed.filter((item) => item.kind === kind).length;

  /** The note as the server has it now, beside the soap the doctor is typing (which only the draft save changes). */
  const take = useCallback((next: Note) => setNote(next), []);

  /** Reads the note again after something failed half way (the AI, or a draft saved elsewhere). */
  const reload = useCallback(async () => {
    try {
      const response = await fetch(stay ? `/api/practitioner/notes/stay/${encodeURIComponent(stay.id)}` : `/api/practitioner/notes/${encodeURIComponent(appointmentId)}`, { cache: "no-store" });
      if (!response.ok) return;
      const fresh = (await response.json()) as Note;
      setNote(fresh);
      return fresh;
    } catch {
      return undefined;
    }
  }, [appointmentId, stay]);

  const startNote = async (withAi: boolean) => {
    setStarting(true);
    setProblem(null);
    const result = await actions.start(stay ? { stayId: stay.id, patientId: visit.patient.id, withAi: false } : { appointmentId, patientId: visit.patient.id, withAi });
    setStarting(false);
    if (!result?.data) {
      setProblem(failed(result));
      return;
    }
    setNote(result.data);
    setSoap(result.data.draft.soap);
    autosave.adopt(result.data.draft.soap, result.data.draft.version);
    setPhase(withAi ? "record" : "work");
  };

  // A stay in the hospital has no scribe and no choice to make: open its note at once, the doctor goes straight to the chart.
  const autoStarted = useRef(false);
  useEffect(() => {
    if (!stay || stay.readOnly || phase !== "start" || autoStarted.current) return;
    autoStarted.current = true;
    void startNote(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stay, phase]);

  /** Hands the conversation to the AI. A failure keeps what was heard, so the doctor can ask again. */
  const readConversation = async (turns: Turn[] | undefined, source: "in_person" | "typed", language?: string, rawText?: string) => {
    if (!note) return;
    setReading(true);
    setProblem(null);
    const result = await actions.analyze({ noteId: note.id, turns, source, language, rawText });
    setReading(false);
    if (result?.data) {
      take(result.data);
      setPhase("work");
      if (turns === undefined) toast.add({ type: "success", title: t("ai.askedToast") });
      return;
    }
    setProblem(failed(result));
    const fresh = await reload();
    if (fresh) setPhase("work");
  };

  // -- items ---------------------------------------------------------------------

  const itemCall = async (call: () => ReturnType<ConsultationActions["addItem"]>): Promise<string | null> => {
    setWorking(true);
    const result = await call();
    setWorking(false);
    if (!result?.data) return failed(result);
    take(result.data);
    return null;
  };

  // An inpatient medicine starts when it is ordered and goes on until the doctor stops it (or its end, when a length is given).
  const addItem = (kind: NoteKind, data: ItemData) =>
    itemCall(() => actions.addItem({ noteId: note!.id, kind, data: stay && kind === "medication_request" && !data.start ? { ...data, start: new Date().toISOString() } : data, key: crypto.randomUUID() }));
  const editItem = (key: string, data: ItemData) => itemCall(() => actions.updateItem({ noteId: note!.id, key, data }));
  const setState = (key: string, state: "suggested" | "confirmed" | "rejected") => itemCall(() => actions.updateItem({ noteId: note!.id, key, state }));

  /** Removing an AI suggestion that is not in the patient record yet puts it back among the suggestions; anything else is withdrawn. */
  const removeItem = (key: string) => {
    const item = note?.items.find((candidate) => candidate.key === key);
    return setState(key, item?.origin === "ai" && !item.inRecord ? "suggested" : "rejected");
  };

  const addSuggested = async (items: NoteItem[]) => {
    for (const item of items) {
      const error = await setState(item.key, "confirmed");
      if (error) {
        setProblem(error);
        return;
      }
    }
  };

  // -- accepting -----------------------------------------------------------------

  const openAccept = async () => {
    setAcceptError(null);
    if (!(await autosave.flushNow())) return;
    setAcceptKey(crypto.randomUUID());
    setAcceptOpen(true);
  };

  const accept = async (reason: string) => {
    if (!note) return;
    setAccepting(true);
    setAcceptError(null);
    const result = await actions.accept({ noteId: note.id, idempotencyKey: acceptKey, changeReason: reason || undefined });
    setAccepting(false);
    if (!result?.data) {
      setAcceptError(failed(result));
      return;
    }
    const first = note.version === 0;
    take(result.data);
    setAcceptOpen(false);
    toast.add({ type: "success", title: t("accept.done"), description: t("accept.doneVersion", { version: result.data.version }) });
    // A visit ends with its note; a stay goes on, so the doctor stays on the chart.
    if (first && !stay) router.push(practitionerPaths.appointments);
  };

  // -- screen --------------------------------------------------------------------

  const status = stay ? stay.status : note === null ? "arrived" : note.version > 0 && note.status === "accepted" ? "finished" : "in-progress";
  const recordState = note === null || note.version === 0 ? t("accept.never") : note.status === "accepted" ? t("accept.state", { version: note.version }) : t("accept.unsaved");
  const emptyNote = soapIsEmpty(soap) && confirmed.length === 0;
  // A note the doctor chose to write alone shows nothing about the AI: no panel, the editor takes the whole width.
  const showAi =
    note !== null &&
    (note.latestTranscriptId !== null || note.aiSoap !== null || note.status === "waiting_for_ai" || note.status === "ai_ready" || note.status === "ai_failed" || note.items.some((item) => item.origin === "ai"));

  return (
    <div
      className="@container/chart flex flex-col gap-4"
      // What is above the work area: the page header and this screen's own header. The latest-vitals line adds one row to it.
      style={{ "--chart-offset": latest ? "13rem" : "11rem" } as CSSProperties}
    >
      <header className="flex flex-wrap items-center gap-3 rounded-xl border bg-card px-3 py-2">
        <Link href={stay ? { pathname: practitionerPaths.inpatients, query: stay.readOnly ? { when: "past" } : {} } : { pathname: practitionerPaths.appointments, query: period === "today" ? {} : { when: period } }} aria-label={chart("back")} className={cn(buttonVariants({ variant: "ghost", size: "icon" }))}>
          <ArrowLeftIcon aria-hidden="true" />
        </Link>
        <Avatar className="size-9">
          <AvatarFallback className="bg-primary/10 font-semibold text-primary">{visit.patient.name.slice(0, 2).toUpperCase()}</AvatarFallback>
        </Avatar>
        <h1 className="text-lg font-semibold">{visit.patient.name}</h1>
        <p className="text-sm text-muted-foreground">{[visit.patient.identifier, format.patient(visit.patient), visit.ward, format.dateTime(visit.start), visit.reason].filter(Boolean).join(" · ")}</p>
        <div className="ms-auto flex flex-wrap items-center gap-2">
          {!visit.patient.allergies ? null : visit.patient.allergies.length > 0 ? (
            <Badge variant="destructive">
              <TriangleAlertIcon aria-hidden="true" />
              {visit.patient.allergies.join(", ")}
            </Badge>
          ) : (
            <Badge variant="success">{chart("noAllergies")}</Badge>
          )}
          {stay ? null : openAdmission?.status === "in-progress" ? (
            <Badge variant="success">
              <BedDoubleIcon aria-hidden="true" />
              {t("admit.inHospital")}
            </Badge>
          ) : admitted || openAdmission?.status === "planned" ? (
            <Badge variant="info">
              <BedDoubleIcon aria-hidden="true" />
              {t("admit.requested")}
            </Badge>
          ) : upcoming ? null : (
            <Button type="button" variant="outline" size="sm" onClick={() => setAdmitOpen(true)}>
              <BedDoubleIcon aria-hidden="true" />
              {t("admit.button")}
            </Button>
          )}
          <Badge variant={statusTone(status)}>{humanizeCode(status)}</Badge>
        </div>
        {latest ? <VitalsSummary reading={latest} className="basis-full ps-12 text-sm font-medium" /> : null}
      </header>

      {phase === "start" && !(stay && !readOnly && !problem) ? (
        <section aria-label={t("start.title")} className="flex flex-col gap-3 rounded-xl border border-primary/30 bg-primary/5 p-4">
          <div>
            <h2 className="font-semibold">{t("start.title")}</h2>
            <p className="text-sm text-muted-foreground">{readOnly ? t("start.stayOver") : stay ? t("start.stayDescription") : upcoming ? t("start.notToday") : t("start.description")}</p>
          </div>
          {upcoming || readOnly ? null : (
            <div className="flex flex-wrap gap-2">
              {stay ? null : (
                <Button type="button" size="lg" disabled={starting} onClick={() => startNote(true)}>
                  {starting ? <Spinner /> : <SparklesIcon aria-hidden="true" />}
                  {starting ? t("start.starting") : t("start.ai")}
                </Button>
              )}
              <Button type="button" size="lg" variant="outline" disabled={starting} onClick={() => startNote(false)}>
                <PencilIcon aria-hidden="true" />
                {t("start.manual")}
              </Button>
            </div>
          )}
          {problem ? (
            <p role="alert" className="text-sm text-destructive">
              {problem}
            </p>
          ) : null}
        </section>
      ) : null}

      {phase === "record" && note ? (
        <>
          <ScribeSession patientName={visit.patient.name} reading={reading} onConversation={(turns, source, language, rawText) => readConversation(turns, source, language, rawText)} onSkip={() => setPhase("work")} />
          {problem ? (
            <p role="alert" className="mx-auto w-full max-w-3xl text-sm text-destructive">
              {problem}
            </p>
          ) : null}
        </>
      ) : null}

      {phase === "work" && note ? (
        <div className={cn("grid items-start gap-4", showAi && "@min-[56rem]/chart:grid-cols-[minmax(0,1fr)_23rem]")}>
          {/* The card takes the height left on the page; the tab content scrolls inside it and the save row stays at the bottom. */}
          <section className="flex h-[calc(100svh-var(--chart-offset))] min-h-96 min-w-0 flex-col gap-3 rounded-xl border bg-card p-4">
            <Tabs value={tab} onValueChange={(value) => setTab(String(value))} className="min-h-0 flex-1">
              <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
                <TabsList className="max-w-full">
                  {/* A hospital stay has no SOAP note: its record is the findings, tests and medicines (and the nurses' charts). */}
                  {stay ? null : <TabsTrigger value="note">{t("tabs.note")}</TabsTrigger>}
                  {NOTE_KINDS.map((kind) => (
                    <TabsTrigger key={kind} value={kind}>
                      {t(`tabs.${kind}`)}
                      {countOf(kind) > 0 ? <span className="text-xs text-muted-foreground">{countOf(kind)}</span> : null}
                    </TabsTrigger>
                  ))}
                  {stay ? null : (
                    <TabsTrigger value="handwritten">
                      {t("tabs.handwritten")}
                      {pages.length > 0 ? <span className="text-xs text-muted-foreground">{pages.length}</span> : null}
                    </TabsTrigger>
                  )}
                  {stay ? (
                    <TabsTrigger value="nursing">
                      {t("tabs.nursing")}
                      {nursing.data && nursing.data.rounds.length > 0 ? <span className="text-xs text-muted-foreground">{nursing.data.rounds.length}</span> : null}
                    </TabsTrigger>
                  ) : null}
                  {stay ? null : (
                    <TabsTrigger value="intake">
                      {t("tabs.intake")}
                      {intakeCount > 0 ? <span className="text-xs text-muted-foreground">{intakeCount}</span> : null}
                    </TabsTrigger>
                  )}
                </TabsList>
                {/* Beside the tabs, and below them when the row is too narrow. */}
                <div className="flex flex-wrap items-center gap-2">
                  {/* Starting the scribe makes no sense once the visit is in the record. */}
                  {stay || showAi || note.version > 0 ? null : (
                    <Button type="button" variant="outline" onClick={() => setPhase("record")}>
                      <SparklesIcon aria-hidden="true" />
                      {t("switchToAi")}
                    </Button>
                  )}
                  {stay ? null : (
                    <Button type="button" variant="outline" onClick={() => setPad({ initial: null, kind: pageKindForTab(tab) })}>
                      <PenLineIcon aria-hidden="true" />
                      {t("handwriting.write")}
                    </Button>
                  )}
                  {note.latestTranscriptId !== null ? <ConversationDialog appointmentId={appointmentId} /> : null}
                </div>
              </div>
              {/* Kept mounted: half-typed text survives a look at another tab. */}
              {stay ? null : (
                <TabsContent value="note" keepMounted className="min-h-0 overflow-y-auto pe-1 pt-3">
                  <fieldset className="min-w-0 border-0 p-0">
                    <SoapEditor soap={soap} onChange={setSoap} />
                  </fieldset>
                </TabsContent>
              )}
              {NOTE_KINDS.map((kind) => (
                <TabsContent key={kind} value={kind} keepMounted className="min-h-0 overflow-y-auto pe-1 pt-3">
                  <fieldset disabled={readOnly} className="min-w-0 border-0 p-0">
                    <ItemsTab
                      kind={kind}
                      items={confirmed.filter((item) => item.kind === kind)}
                      suggestions={note.items.filter((item) => item.state === "suggested" && item.kind === kind)}
                      stay={Boolean(stay)}
                      readOnly={readOnly}
                      disabled={working}
                      onAdd={addItem}
                      onUpdate={editItem}
                      onRemove={removeItem}
                      onReview={setState}
                      doses={stayMedicines.data ?? null}
                      pages={pages.filter((page) => page.kind === pageKindForTab(kind))}
                      onWrite={() => setPad({ initial: null, kind: pageKindForTab(kind) })}
                      onEditPage={(page) => setPad({ initial: page, kind: page.kind })}
                      onRemovePage={(id) => setPages((current) => current.filter((page) => page.id !== id))}
                    />
                  </fieldset>
                </TabsContent>
              ))}
              {stay ? null : (
                <TabsContent value="handwritten" className="min-h-0 overflow-y-auto pe-1 pt-3">
                  <HandwrittenTab
                    pages={pages}
                    onWrite={() => setPad({ initial: null, kind: "notes" })}
                    onEdit={(page) => setPad({ initial: page, kind: page.kind })}
                    onRemove={(id) => setPages((current) => current.filter((page) => page.id !== id))}
                  />
                </TabsContent>
              )}
              {stay ? (
                <TabsContent value="nursing" keepMounted className="min-h-0 overflow-y-auto pe-1 pt-3">
                  <NursingPanel stayId={stay.id} since={stay.start} />
                </TabsContent>
              ) : null}
              {stay ? null : (
                <TabsContent value="intake" className="min-h-0 overflow-y-auto pe-1 pt-3">
                  <IntakePanel appointmentId={appointmentId} vitals={vitals} lifestyle={lifestyle} />
                </TabsContent>
              )}
            </Tabs>
            {pad ? (
              <HandwritingPad
                initial={pad.initial}
                defaultKind={pad.kind}
                patient={visit.patient}
                onClose={() => setPad(null)}
                onSave={(page) => {
                  setPages((current) => (current.some((item) => item.id === page.id) ? current.map((item) => (item.id === page.id ? page : item)) : [...current, page]));
                  setPad(null);
                  toast.add({ type: "success", title: t("handwriting.added") });
                }}
              />
            ) : null}

            <div className="flex shrink-0 flex-wrap items-center gap-3 border-t pt-3">
              <div className="min-w-0 flex-1 text-sm" aria-live="polite">
                <p className="flex items-center gap-1.5 text-muted-foreground">
                  {autosave.state === "saving" ? <Spinner className="size-3.5" /> : null}
                  {autosave.state === "saving" ? t("save.saving") : autosave.state === "saved" ? t("save.saved") : null}
                </p>
                {autosave.state === "error" ? (
                  <p role="alert" className="flex flex-wrap items-center gap-2 text-destructive">
                    {t("save.failed")}
                    <Button type="button" variant="outline" size="xs" onClick={autosave.retry}>
                      {t("save.retry")}
                    </Button>
                  </p>
                ) : null}
                {autosave.state === "conflict" ? (
                  <p role="alert" className="flex flex-wrap items-center gap-2 text-destructive">
                    {t("save.conflict")}
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      onClick={async () => {
                        const fresh = await reload();
                        if (!fresh) return;
                        setSoap(fresh.draft.soap);
                        autosave.adopt(fresh.draft.soap, fresh.draft.version);
                      }}
                    >
                      {t("save.reload")}
                    </Button>
                  </p>
                ) : null}
                <p className="flex items-center gap-1.5 font-medium">
                  {note.status === "accepted" ? <CircleCheckIcon className="size-4 text-primary" aria-hidden="true" /> : null}
                  {recordState}
                </p>
              </div>
              {note.status === "accepted" || readOnly ? null : (
                <Button type="button" size="lg" disabled={accepting || working} onClick={openAccept}>
                  {note.version > 0 && !stay ? t("accept.amend") : t("accept.button")}
                </Button>
              )}
            </div>
            {problem ? (
              <p role="alert" className="text-sm text-destructive">
                {problem}
              </p>
            ) : null}
          </section>

          {showAi ? (
          <aside className="min-w-0 rounded-xl border bg-card p-4 @min-[56rem]/chart:h-[calc(100svh-var(--chart-offset))] @min-[56rem]/chart:overflow-y-auto" aria-label={t("ai.title")}>
            <SuggestionsPanel
              note={note}
              soap={soap}
              asking={reading}
              disabled={working}
              onUsePart={(id: SoapPartId) => note.aiSoap && setSoap(applyPart(soap, note.aiSoap, id))}
              onUseAll={() => note.aiSoap && setSoap(applyAllParts(soap, note.aiSoap))}
              onAdd={(item) => void addSuggested([item])}
              onDismiss={(item) => void setState(item.key, "rejected")}
              onAddAll={(kind) => void addSuggested(note.items.filter((item) => item.state === "suggested" && item.kind === kind))}
              onAskAgain={() => void readConversation(undefined, "in_person")}
            />
          </aside>
          ) : null}
        </div>
      ) : null}

      <AdmissionDialog
        open={admitOpen}
        onOpenChange={setAdmitOpen}
        patient={{ id: visit.patient.id, name: visit.patient.name }}
        appointmentId={appointmentId}
        modes={ADMIT_MODES}
        action={admitAction}
        onDone={() => {
          setAdmitted(true);
          toast.add({ type: "success", title: t("admit.done") });
          // The visit is over (the Appointment is fulfilled): back to today's list.
          router.push({ pathname: practitionerPaths.appointments, query: { when: "today" } });
        }}
      />
      <AcceptDialog open={acceptOpen} amending={!stay && (note?.version ?? 0) > 0} empty={emptyNote} busy={accepting} error={acceptError} onOpenChange={setAcceptOpen} onConfirm={accept} />
    </div>
  );
}

function emptyDraft(): Soap {
  return { subjective: { chiefComplaint: "", history: "", symptoms: [] }, findings: [], assessment: { possibleConditions: [], reasoning: "" }, plan: { nextSteps: [], whenToSeekCare: "" }, summary: "" };
}
