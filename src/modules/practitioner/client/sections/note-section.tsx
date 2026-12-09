"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { NOTE_PARTS, noteToDraft, type NoteDraft } from "../../entities/chart";
import type { QuestionnaireResponse } from "../../entities/fhir";
import { useChartFormat } from "../use-chart-format";

/** The SOAP note. The draft is held by the chart screen, so changing tabs or finishing the visit never loses it. */
export function NoteSection({
  note,
  draft,
  readOnly,
  onDraft,
  onSave,
  observed,
}: {
  note: QuestionnaireResponse | null;
  draft: NoteDraft;
  readOnly: boolean;
  onDraft: (draft: NoteDraft) => void;
  onSave: () => void;
  /** What was recorded under Observations, shown by the Objective box so it is not typed twice. */
  observed: string[];
}) {
  const t = useTranslations("practitioner.chart");
  const format = useChartFormat();
  const saved = noteToDraft(note);
  const dirty = NOTE_PARTS.some((part) => draft[part] !== saved[part]);

  return (
    <div className="flex flex-col gap-4">
      {NOTE_PARTS.map((part) => (
        <div key={part} className="flex gap-3">
          <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 font-semibold text-primary">
            {part[0].toUpperCase()}
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <label className="flex flex-col gap-1.5 text-sm font-medium">
              {t(`note.${part}`)}
              <Textarea
                value={draft[part]}
                readOnly={readOnly}
                maxLength={2000}
                placeholder={readOnly ? "" : t(`note.${part}Hint`)}
                onChange={(event) => onDraft({ ...draft, [part]: event.target.value })}
                className="font-normal"
              />
            </label>
            {part === "objective" && observed.length > 0 ? (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs text-muted-foreground">{t("note.fromObservations")}</span>
                <ul className="contents">
                  {observed.map((line, index) => (
                    <li key={index} className="rounded-md bg-muted px-2 py-0.5 text-xs">
                      {line}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </div>
      ))}
      {!readOnly ? (
        <div className="flex flex-wrap items-center justify-end gap-3">
          <p role="status" className="text-xs text-muted-foreground">
            {dirty ? t("note.unsaved") : note ? t("note.savedAt", { when: format.dateTime(note.authored) }) : ""}
          </p>
          <Button type="button" disabled={!dirty} onClick={onSave}>
            {t("note.save")}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
