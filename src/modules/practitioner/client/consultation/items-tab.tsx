"use client";

import { useState } from "react";
import { ChevronDownIcon, ListChecksIcon, PencilIcon, PenLineIcon, PlusIcon, ReplaceIcon, SparklesIcon, SquareIcon, XIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { useDateTime } from "@/modules/shared/client/datetime/use-date-time";
import { OrderableBrowseDialog } from "@/modules/shared/client/terminology/orderable-browse-dialog";
import type { MarChart } from "@/modules/shared/entities/mar";
import { orderableCategory, type OrderableConcept } from "@/modules/shared/entities/terminology/orderable-services";
import type { ItemData, NoteItem, NoteKind } from "../../entities/note";
import { DoseLine } from "./dose-line";
import type { HandwrittenPrescription } from "../../entities/handwriting";
import { HandwritingPad } from "../handwriting/handwriting-pad";
import { HandwrittenCard } from "../handwriting/handwritten-card";
import { ItemForm } from "./item-form";
import { useMedicineDetails } from "./medicine-fields";

/** One solid tint for the AI button (when open), its panel and the notch between them, so they match exactly. */
const AI_SURFACE = "bg-[color-mix(in_oklab,var(--primary)_14%,var(--card))]";

/** The line under an entry's name: its other fields, in the order the form shows them. */
const fieldsLine = (data: ItemData): string =>
  Object.entries(data)
    // Codes, the code system and the official name travel with an entry but are not shown on its line.
    .filter(([name]) => name !== "display" && name !== "note" && !name.endsWith("_code") && name !== "display_official" && name !== "display_system")
    .map(([, value]) => value)
    .join(" · ");

/** The reason a doctor gives for stopping a medicine, asked in the row itself. */
function StopForm({ name, onCancel, onConfirm }: { name: string; onCancel: () => void; onConfirm: (reason: string) => Promise<string | null> }) {
  const t = useTranslations("practitioner.consultation.items.order");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={async (event) => {
        event.preventDefault();
        if (!reason.trim()) return setError(t("reasonRequired"));
        setError(await onConfirm(reason.trim()));
      }}
    >
      <label className="text-sm font-medium" htmlFor={`stop-${name}`}>
        {t("stopTitle", { name })}
      </label>
      <Textarea id={`stop-${name}`} value={reason} onChange={(event) => {
          setReason(event.target.value);
          setError(null);
        }} rows={2} autoFocus aria-invalid={error ? true : undefined} />
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <div className="flex gap-2">
        <Button type="submit" size="sm" variant="destructive">
          {t("stopConfirm")}
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={onCancel}>
          {t("cancel")}
        </Button>
      </div>
    </form>
  );
}

/** One kind of entry in the note (diagnoses, findings, tests or medicines): the list, adding, editing and removing. */
export function ItemsTab({
  kind,
  items,
  suggestions,
  stay,
  readOnly,
  disabled,
  onAdd,
  onUpdate,
  onRemove,
  onReview,
  doses,
  patientName,
}: {
  kind: NoteKind;
  items: NoteItem[];
  /** What the AI suggested for this kind and the doctor has not decided on yet. */
  suggestions: NoteItem[];
  /** The note belongs to an inpatient stay: a medicine goes on until it is stopped, and is stopped or replaced, not edited. */
  stay?: boolean;
  /** The stay is over: what was written is shown, with no button that adds, edits, stops or replaces. */
  readOnly?: boolean;
  disabled?: boolean;
  onAdd: (kind: NoteKind, data: ItemData) => Promise<string | null>;
  onUpdate: (key: string, data: ItemData) => Promise<string | null>;
  onRemove: (key: string) => Promise<string | null>;
  /** Adds (confirms) or dismisses (rejects) one suggestion. */
  onReview: (key: string, state: "confirmed" | "rejected") => Promise<string | null>;
  /** A stay's medication chart (what the pharmacy did, the doses given): shown under each medicine that is in the record. Null when it could not be read. */
  doses?: MarChart | null;
  /** For the handwritten page's heading. */
  patientName?: string;
}) {
  const t = useTranslations("practitioner.consultation.items");
  const ai = useTranslations("practitioner.consultation.ai");
  const orderable = useTranslations("orderable");
  const order = useTranslations("practitioner.consultation.items.order");
  const clock = useDateTime();
  const medicineDetails = useMedicineDetails();
  const orders = stay && kind === "medication_request";
  // An outpatient prescription can also be written by hand, on a full-screen page (a tablet and a stylus). Kept on this screen only for now.
  const handwritable = kind === "medication_request" && !stay;
  const [writing, setWriting] = useState(false);
  const [handwritten, setHandwritten] = useState<HandwrittenPrescription | null>(null);
  // A medicine's line is built from its numbers; the other kinds list their fields.
  const detailsOf = (data: ItemData) => (kind === "medication_request" ? medicineDetails(data) : fieldsLine(data));
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [stopping, setStopping] = useState<string | null>(null);
  const [replacing, setReplacing] = useState<string | null>(null);
  const nameOf = (key: string | undefined) => items.find((candidate) => candidate.key === key)?.data.display ?? "";
  const stoppedNow = (item: NoteItem, reason: string): ItemData => ({ ...item.data, status: "stopped", stop_reason: reason, stopped_at: new Date().toISOString() });
  const [problem, setProblem] = useState<string | null>(null);
  const [aiOpen, setAiOpen] = useState(false);
  const [browsing, setBrowsing] = useState(false);

  /** Adds the tests ticked in the browse dialog, one order each; stops at the first that fails. */
  const addTicked = async (concepts: OrderableConcept[]) => {
    for (const concept of concepts) {
      const category = concept.kind ? orderableCategory(concept.kind) : undefined;
      const error = await onAdd(kind, {
        display: concept.display,
        display_code: concept.code,
        display_official: concept.officialName,
        ...(category && { category: category.display, category_code: category.code }),
      });
      if (error) return error;
    }
    return null;
  };

  /** Adds suggestions one after another, so a failure stops at the one that failed. */
  const review = async (rows: NoteItem[], state: "confirmed" | "rejected") => {
    for (const row of rows) {
      const error = await onReview(row.key, state);
      if (error) {
        setProblem(error);
        return;
      }
    }
    setProblem(null);
  };

  // The panel closes itself once the last suggestion is dealt with.
  const showAi = aiOpen && suggestions.length > 0;

  return (
    <div className="flex flex-col gap-3">
      {adding && suggestions.length === 0 ? null : (
        <div className="flex flex-wrap items-center gap-2">
          {adding || readOnly ? null : (
            <Button type="button" variant="outline" disabled={disabled} onClick={() => setAdding(true)}>
              <PlusIcon aria-hidden="true" />
              {t(`add.${kind}`)}
            </Button>
          )}
          {handwritable && !adding && !readOnly ? (
            <Button type="button" variant="outline" disabled={disabled} onClick={() => setWriting(true)}>
              <PenLineIcon aria-hidden="true" />
              {t("writeByHand")}
            </Button>
          ) : null}
          {kind === "service_request" && !adding && !readOnly ? (
            <Button type="button" variant="outline" disabled={disabled} onClick={() => setBrowsing(true)}>
              <ListChecksIcon aria-hidden="true" />
              {orderable("browse")}
            </Button>
          ) : null}
          {suggestions.length > 0 ? (
            // The notch under the button points into the panel, so the two read as one dropdown.
            <div className="relative ms-auto">
              <Button
                type="button"
                variant="outline"
                className={cn("border-primary/50 text-primary", showAi && AI_SURFACE)}
                aria-expanded={showAi}
                onClick={() => setAiOpen(!aiOpen)}
              >
                <SparklesIcon aria-hidden="true" />
                {t("suggestions")}
                <Badge variant="outline">{suggestions.length}</Badge>
                <ChevronDownIcon className={cn("transition-transform motion-reduce:transition-none", showAi && "rotate-180")} aria-hidden="true" />
              </Button>
              {showAi ? <span aria-hidden="true" className={cn("absolute start-1/2 top-[calc(100%+0.375rem)] z-10 size-3 -translate-x-1/2 rotate-45 border-s border-t border-primary/50", AI_SURFACE)} /> : null}
            </div>
          ) : null}
        </div>
      )}
      {showAi ? (
        <section aria-label={t("suggestions")} className={cn("flex flex-col gap-2 rounded-lg border border-primary/50 p-3", AI_SURFACE)}>
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-sm font-medium">
                <SparklesIcon className="size-4 text-primary" aria-hidden="true" />
                {t("suggestions")}
              </p>
              <p className="text-sm text-muted-foreground">{ai("description")}</p>
            </div>
            {suggestions.length > 1 ? (
              <Button type="button" variant="ghost" size="sm" disabled={disabled} onClick={() => void review(suggestions, "confirmed")}>
                {ai("addAll")}
              </Button>
            ) : null}
          </div>
          <ul className="flex flex-col gap-1.5">
            {suggestions.map((row) => (
              <li key={row.key} className="flex items-start gap-1.5 rounded-lg border bg-card p-2.5">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium break-words">{row.data.display}</p>
                  {detailsOf(row.data) ? <p className="text-xs text-muted-foreground break-words">{detailsOf(row.data)}</p> : null}
                </div>
                <Button type="button" variant="outline" size="sm" disabled={disabled} aria-label={ai("addLabel", { name: row.data.display })} onClick={() => void review([row], "confirmed")}>
                  <PlusIcon aria-hidden="true" />
                  {ai("add")}
                </Button>
                <Button type="button" variant="ghost" size="icon-sm" disabled={disabled} aria-label={ai("dismissLabel", { name: row.data.display })} onClick={() => void review([row], "rejected")}>
                  <XIcon aria-hidden="true" />
                </Button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {!adding ? null : (
        <ItemForm
          kind={kind}
          submitLabel={t("save")}
          autoFocus
          onCancel={() => setAdding(false)}
          onSubmit={async (data) => {
            const error = await onAdd(kind, data);
            if (!error) setAdding(false);
            return error;
          }}
        />
      )}
      {kind === "service_request" ? (
        <OrderableBrowseDialog
          open={browsing}
          onOpenChange={setBrowsing}
          orderedCodes={new Set(items.map((item) => item.data.display_code).filter(Boolean))}
          onConfirm={addTicked}
        />
      ) : null}
      {problem ? (
        <p role="alert" className="text-sm text-destructive">
          {problem}
        </p>
      ) : null}
      {replacing ? (
        <div className="flex flex-col gap-2 rounded-lg border border-primary/50 p-3">
          <p className="text-sm text-muted-foreground">{order("replaceHint", { name: nameOf(replacing) })}</p>
          <ItemForm
            kind={kind}
            initial={Object.fromEntries(Object.entries(items.find((candidate) => candidate.key === replacing)?.data ?? {}).filter(([name]) => !["start", "status", "stop_reason", "stopped_at", "replaces"].includes(name)))}
            submitLabel={order("replaceConfirm")}
            autoFocus
            onCancel={() => setReplacing(null)}
            onSubmit={async (data) => {
              const old = items.find((candidate) => candidate.key === replacing);
              if (!old) return null;
              const added = await onAdd(kind, { ...data, replaces: old.key, start: new Date().toISOString() });
              if (added) return added;
              const stopped = await onUpdate(old.key, stoppedNow(old, order("replacedReason", { name: data.display ?? "" })));
              if (!stopped) setReplacing(null);
              return stopped;
            }}
          />
        </div>
      ) : null}
      {handwritable && handwritten ? <HandwrittenCard page={handwritten} disabled={readOnly} onEdit={() => setWriting(true)} onRemove={() => setHandwritten(null)} /> : null}
      {writing ? (
        <HandwritingPad
          initial={handwritten}
          patientName={patientName ?? ""}
          onClose={() => setWriting(false)}
          onSave={(page) => {
            setHandwritten(page);
            setWriting(false);
          }}
        />
      ) : null}
      {items.length === 0 && !adding && !(handwritable && handwritten) ? <p className="text-sm text-muted-foreground">{t(`empty.${kind}`)}</p> : null}
      <ul className="flex flex-col gap-2">
        {items.map((item) => (
          <li key={item.key} className={cn("rounded-lg border bg-card p-3", orders && item.data.status === "stopped" && "bg-muted/40")}>
            {stopping === item.key ? (
              <StopForm
                name={item.data.display ?? ""}
                onCancel={() => setStopping(null)}
                onConfirm={async (reason) => {
                  const error = await onUpdate(item.key, stoppedNow(item, reason));
                  if (!error) setStopping(null);
                  return error;
                }}
              />
            ) : editing === item.key ? (
              <ItemForm
                kind={kind}
                initial={item.data}
                submitLabel={t("saveChanges")}
                autoFocus
                onCancel={() => setEditing(null)}
                onSubmit={async (data) => {
                  const error = await onUpdate(item.key, data);
                  if (!error) setEditing(null);
                  return error;
                }}
              />
            ) : (
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 font-medium">
                    <span className={cn("break-words", orders && item.data.status === "stopped" && "text-muted-foreground line-through")}>{item.data.display}</span>
                    {orders && item.data.status === "stopped" ? <Badge variant="outline">{order("stopped")}</Badge> : null}
                    {item.origin === "ai" ? (
                      <Badge variant="secondary">
                        <SparklesIcon aria-hidden="true" />
                        {t("fromAi")}
                      </Badge>
                    ) : null}
                    {item.inRecord ? <Badge variant="outline">{t("inRecord")}</Badge> : null}
                  </p>
                  {detailsOf(item.data) ? <p className="text-sm text-muted-foreground break-words">{detailsOf(item.data)}</p> : null}
                  {orders ? (
                    <p className="text-sm text-muted-foreground">
                      {[
                        item.data.start ? order("startedAt", { when: clock.dateTime(item.data.start) }) : null,
                        item.data.status === "stopped" ? order("stoppedAt", { when: clock.dateTime(item.data.stopped_at) }) : item.data.duration_value ? null : order("untilStopped"),
                        item.data.replaces ? order("replaces", { name: nameOf(item.data.replaces) }) : null,
                        items.some((other) => other.data.replaces === item.key) ? order("replacedBy", { name: items.find((other) => other.data.replaces === item.key)?.data.display ?? "" }) : null,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  ) : null}
                  {orders && item.data.status === "stopped" ? <p className="text-sm break-words">{order("reason", { reason: item.data.stop_reason ?? "" })}</p> : null}
                  {item.data.note ? <p className="text-sm break-words">{item.data.note}</p> : null}
                  {orders && item.inRecord && doses ? <DoseLine chart={doses} itemKey={item.key} /> : null}
                </div>
                {disabled || readOnly || (orders && item.data.status === "stopped") ? null : orders && item.inRecord ? (
                  <div className="flex shrink-0 gap-1">
                    <Button type="button" variant="outline" size="sm" onClick={() => setReplacing(item.key)}>
                      <ReplaceIcon aria-hidden="true" />
                      {order("replace")}
                    </Button>
                    <Button type="button" variant="outline" size="sm" onClick={() => setStopping(item.key)}>
                      <SquareIcon aria-hidden="true" />
                      {order("stop")}
                    </Button>
                  </div>
                ) : (
                  <div className="flex shrink-0 gap-1">
                    <Button type="button" variant="ghost" size="icon-sm" aria-label={t("edit")} onClick={() => setEditing(item.key)}>
                      <PencilIcon aria-hidden="true" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={t("removeLabel", { name: item.data.display })}
                      onClick={async () => setProblem(await onRemove(item.key))}
                    >
                      <XIcon aria-hidden="true" />
                    </Button>
                  </div>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
