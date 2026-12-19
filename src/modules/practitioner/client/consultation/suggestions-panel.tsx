"use client";

import { CheckIcon, PlusIcon, RefreshCwIcon, SparklesIcon, XIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { NOTE_KINDS, type ItemData, type Note, type NoteItem, type NoteKind, type Soap } from "../../entities/note";
import { SOAP_PARTS, partIsUsed, suggestedParts, type SoapPartId } from "../../entities/soap-parts";

const detailsOf = (data: ItemData): string =>
  Object.entries(data)
    .filter(([name]) => name !== "display" && name !== "note")
    .map(([, value]) => value)
    .join(" · ");

const asText = (value: string | string[]) => (Array.isArray(value) ? value.join(", ") : value);

/**
 * Everything the AI suggested, beside the note. Nothing here is in the note until the doctor adds it: a part of the
 * suggested SOAP is added to what is written, an entry moves to its tab, and anything can be dismissed. The entries of
 * one kind are also offered in their own tab (`ItemsTab`); both read the same state.
 */
export function SuggestionsPanel({
  note,
  soap,
  asking,
  disabled,
  onUsePart,
  onUseAll,
  onAdd,
  onDismiss,
  onAddAll,
  onAskAgain,
}: {
  note: Note;
  soap: Soap;
  asking: boolean;
  disabled?: boolean;
  onUsePart: (id: SoapPartId) => void;
  onUseAll: () => void;
  onAdd: (item: NoteItem) => void;
  onDismiss: (item: NoteItem) => void;
  onAddAll: (kind: NoteKind) => void;
  onAskAgain: () => void;
}) {
  const t = useTranslations("practitioner.consultation");
  const suggested = note.items.filter((item) => item.state === "suggested");
  const parts = note.aiSoap ? suggestedParts(note.aiSoap) : [];
  const nothing = parts.length === 0 && suggested.length === 0;
  const allUsed = note.aiSoap ? parts.every((id) => partIsUsed(soap, note.aiSoap!, id)) : true;

  return (
    <section aria-label={t("ai.title")} className="flex min-w-0 flex-col gap-4">
      <header className="flex items-start gap-2">
        <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
          <SparklesIcon className="size-4" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold">{t("ai.title")}</h2>
          <p className="text-sm text-muted-foreground">{t("ai.description")}</p>
        </div>
      </header>

      {note.status === "ai_failed" ? (
        <Alert variant="destructive">
          <AlertDescription>{t("ai.failed")}</AlertDescription>
        </Alert>
      ) : null}

      {nothing ? <p className="text-sm text-muted-foreground">{note.latestTranscriptId ? t("ai.noneAfter") : t("ai.none")}</p> : null}

      {note.aiSoap && parts.length > 0 ? (
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-medium">{t("ai.note")}</h3>
            {allUsed ? null : (
              <Button type="button" variant="ghost" size="sm" disabled={disabled} onClick={onUseAll}>
                {t("ai.useAll")}
              </Button>
            )}
          </div>
          <ul className="flex flex-col gap-2">
            {SOAP_PARTS.filter((part) => parts.includes(part.id)).map((part) => {
              const used = partIsUsed(soap, note.aiSoap!, part.id);
              return (
                <li key={part.id} className="flex items-start gap-2 rounded-lg border bg-card p-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-muted-foreground">{labelOf(t, part.id)}</p>
                    <p className="text-sm break-words whitespace-pre-line">{asText(part.read(note.aiSoap!))}</p>
                  </div>
                  <Button type="button" variant={used ? "ghost" : "outline"} size="sm" disabled={disabled || used} onClick={() => onUsePart(part.id)}>
                    {used ? <CheckIcon aria-hidden="true" /> : <PlusIcon aria-hidden="true" />}
                    {used ? t("ai.used") : t("ai.use")}
                  </Button>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      {suggested.length > 0 ? (
        <div className="flex flex-col gap-3">
          <h3 className="text-sm font-medium">{t("ai.items")}</h3>
          {NOTE_KINDS.map((kind) => {
            const rows = suggested.filter((item) => item.kind === kind);
            if (rows.length === 0) return null;
            return (
              <div key={kind} className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-xs text-muted-foreground">{t(`tabs.${kind}`)}</h4>
                  {rows.length > 1 ? (
                    <Button type="button" variant="ghost" size="xs" disabled={disabled} onClick={() => onAddAll(kind)}>
                      {t("ai.addAll")}
                    </Button>
                  ) : null}
                </div>
                <ul className="flex flex-col gap-1.5">
                  {rows.map((item) => (
                    <li key={item.key} className="flex items-start gap-1.5 rounded-lg border bg-card p-2.5">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium break-words">{item.data.display}</p>
                        {detailsOf(item.data) ? <p className="text-xs text-muted-foreground break-words">{detailsOf(item.data)}</p> : null}
                      </div>
                      <Button type="button" variant="outline" size="sm" disabled={disabled} aria-label={t("ai.addLabel", { name: item.data.display })} onClick={() => onAdd(item)}>
                        <PlusIcon aria-hidden="true" />
                        {t("ai.add")}
                      </Button>
                      <Button type="button" variant="ghost" size="icon-sm" disabled={disabled} aria-label={t("ai.dismissLabel", { name: item.data.display })} onClick={() => onDismiss(item)}>
                        <XIcon aria-hidden="true" />
                      </Button>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      ) : null}

      {note.latestTranscriptId ? (
        <Button type="button" variant="outline" className="self-start" disabled={asking || disabled} onClick={onAskAgain}>
          <RefreshCwIcon className={asking ? "motion-safe:animate-spin" : undefined} aria-hidden="true" />
          {asking ? t("ai.asking") : t("ai.again")}
        </Button>
      ) : null}
    </section>
  );
}

function labelOf(t: ReturnType<typeof useTranslations<"practitioner.consultation">>, id: SoapPartId): string {
  switch (id) {
    case "summary":
      return t("soap.summary");
    case "chiefComplaint":
      return t("soap.chiefComplaint");
    case "history":
      return t("soap.history");
    case "symptoms":
      return t("soap.symptoms");
    case "findings":
      return t("soap.findings");
    case "possibleConditions":
      return t("soap.possibleConditions");
    case "reasoning":
      return t("soap.reasoning");
    case "nextSteps":
      return t("soap.nextSteps");
    case "whenToSeekCare":
      return t("soap.whenToSeekCare");
  }
}
