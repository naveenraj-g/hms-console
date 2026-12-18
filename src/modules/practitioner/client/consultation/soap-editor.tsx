"use client";

import { useId } from "react";
import { useTranslations } from "next-intl";
import { Textarea } from "@/components/ui/textarea";
import type { Soap } from "../../entities/note";
import { LinesField } from "./lines-field";

function TextBox({ label, hint, value, rows = 3, disabled, onChange }: { label: string; hint?: string; value: string; rows?: number; disabled?: boolean; onChange: (value: string) => void }) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <Textarea id={id} value={value} rows={rows} disabled={disabled} aria-describedby={hint ? `${id}-hint` : undefined} onChange={(event) => onChange(event.target.value)} />
      {hint ? (
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-3 rounded-lg border p-3">
      <legend className="px-1 text-sm font-semibold">{title}</legend>
      {children}
    </fieldset>
  );
}

/** The doctor's SOAP note: four short groups and a summary. Every change goes to `onChange` (the screen autosaves it). */
export function SoapEditor({ soap, disabled, onChange }: { soap: Soap; disabled?: boolean; onChange: (soap: Soap) => void }) {
  const t = useTranslations("practitioner.consultation.soap");
  const hint = t("perLine");

  return (
    <div className="flex flex-col gap-4">
      <TextBox label={t("summary")} hint={t("summaryHint")} value={soap.summary} rows={2} disabled={disabled} onChange={(summary) => onChange({ ...soap, summary })} />
      <Group title={t("sections.subjective")}>
        <TextBox label={t("chiefComplaint")} value={soap.subjective.chiefComplaint} rows={2} disabled={disabled} onChange={(chiefComplaint) => onChange({ ...soap, subjective: { ...soap.subjective, chiefComplaint } })} />
        <TextBox label={t("history")} value={soap.subjective.history} disabled={disabled} onChange={(history) => onChange({ ...soap, subjective: { ...soap.subjective, history } })} />
        <LinesField label={t("symptoms")} hint={hint} value={soap.subjective.symptoms} disabled={disabled} onChange={(symptoms) => onChange({ ...soap, subjective: { ...soap.subjective, symptoms } })} />
      </Group>
      <Group title={t("sections.objective")}>
        <LinesField label={t("findings")} hint={hint} value={soap.findings} disabled={disabled} onChange={(findings) => onChange({ ...soap, findings })} />
      </Group>
      <Group title={t("sections.assessment")}>
        <LinesField label={t("possibleConditions")} hint={hint} value={soap.assessment.possibleConditions} disabled={disabled} onChange={(possibleConditions) => onChange({ ...soap, assessment: { ...soap.assessment, possibleConditions } })} />
        <TextBox label={t("reasoning")} value={soap.assessment.reasoning} disabled={disabled} onChange={(reasoning) => onChange({ ...soap, assessment: { ...soap.assessment, reasoning } })} />
      </Group>
      <Group title={t("sections.plan")}>
        <LinesField label={t("nextSteps")} hint={hint} value={soap.plan.nextSteps} disabled={disabled} onChange={(nextSteps) => onChange({ ...soap, plan: { ...soap.plan, nextSteps } })} />
        <TextBox label={t("whenToSeekCare")} value={soap.plan.whenToSeekCare} rows={2} disabled={disabled} onChange={(whenToSeekCare) => onChange({ ...soap, plan: { ...soap.plan, whenToSeekCare } })} />
      </Group>
    </div>
  );
}
