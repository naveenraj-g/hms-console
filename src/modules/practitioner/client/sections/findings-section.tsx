"use client";

import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FINDING_CATALOG } from "../../entities/catalog";
import { PRESENCE, type Finding, type Presence } from "../../entities/chart";
import type { Observation } from "../../entities/fhir";
import { EntryList } from "../entry-list";
import { useChartFormat } from "../use-chart-format";

type Draft = Record<string, { presence: Presence; note: string }>;

/**
 * Examination findings. The doctor marks only what was looked for, as present or absent (a finding left unmarked was
 * not examined, which is not the same as absent), then records them together.
 */
export function FindingsSection({
  observations,
  readOnly,
  onRecord,
  onMistake,
}: {
  observations: Observation[];
  readOnly: boolean;
  onRecord: (findings: Finding[]) => void;
  onMistake: (id: string) => void;
}) {
  const t = useTranslations("practitioner.chart");
  const format = useChartFormat();
  const [draft, setDraft] = useState<Draft>({});
  const [added, setAdded] = useState<string[]>([]);
  const [other, setOther] = useState("");
  const count = Object.keys(draft).length;

  /** Choosing the same answer again unmarks the finding. */
  const mark = (name: string, presence: Presence) => {
    const next = { ...draft };
    if (next[name]?.presence === presence) delete next[name];
    else next[name] = { presence, note: next[name]?.note ?? "" };
    setDraft(next);
  };

  const addOther = () => {
    const name = other.trim();
    if (!name) return;
    const known = [...added, ...FINDING_CATALOG.flatMap((group) => group.names)];
    const existing = known.find((item) => item.toLowerCase() === name.toLowerCase());
    if (!existing) setAdded([...added, name]);
    setDraft({ ...draft, [existing ?? name]: { presence: "present", note: draft[existing ?? name]?.note ?? "" } });
    setOther("");
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    onRecord(Object.entries(draft).map(([name, value]) => ({ name, ...value })));
    setDraft({});
    setAdded([]);
  };

  const groups = [...FINDING_CATALOG.map((group) => ({ title: t(`findings.${group.group}`), names: group.names })), ...(added.length > 0 ? [{ title: t("findings.otherHeading"), names: added }] : [])];

  return (
    <div className="flex flex-col gap-4">
      {!readOnly ? (
        <form onSubmit={submit} className="flex flex-col gap-3">
          {groups.map((group) => (
            <fieldset key={group.title} className="flex flex-col">
              <legend className="mb-1 text-xs text-muted-foreground">{group.title}</legend>
              <ul className="divide-y rounded-lg border">
                {group.names.map((name) => (
                  <li key={name} className="flex flex-wrap items-center gap-2 px-3 py-1.5">
                    <span className="min-w-40 flex-1 font-medium">{name}</span>
                    {draft[name] ? (
                      <Input
                        value={draft[name].note}
                        maxLength={200}
                        placeholder={t("findings.note")}
                        aria-label={`${t("findings.note")}: ${name}`}
                        onChange={(event) => setDraft({ ...draft, [name]: { ...draft[name], note: event.target.value } })}
                        className="h-8 w-48 max-w-full"
                      />
                    ) : null}
                    <span role="group" aria-label={name} className="flex gap-1">
                      {PRESENCE.map((presence) => (
                        <Button key={presence} type="button" size="sm" variant={draft[name]?.presence === presence ? "default" : "outline"} aria-pressed={draft[name]?.presence === presence} onClick={() => mark(name, presence)}>
                          {t(`findings.${presence}`)}
                        </Button>
                      ))}
                    </span>
                  </li>
                ))}
              </ul>
            </fieldset>
          ))}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex min-w-0 gap-2">
              <Input
                value={other}
                maxLength={120}
                placeholder={t("findings.other")}
                aria-label={t("findings.other")}
                onChange={(event) => setOther(event.target.value)}
                onKeyDown={(event) => {
                  // Enter adds the finding; it must not record the form.
                  if (event.key !== "Enter") return;
                  event.preventDefault();
                  addOther();
                }}
              />
              <Button type="button" variant="outline" disabled={!other.trim()} onClick={addOther}>
                {t("findings.add")}
              </Button>
            </span>
            <Button type="submit" disabled={count === 0}>
              {t("findings.record", { count })}
            </Button>
          </div>
        </form>
      ) : null}
      <EntryList
        empty={t("findings.empty")}
        action={readOnly ? undefined : { label: t("mistake"), run: onMistake }}
        entries={[...observations].reverse().map((item) => ({
          id: item.id,
          title: format.observation(item),
          detail: [item.note?.[0]?.text, format.dateTime(item.effectiveDateTime)].filter(Boolean).join(" · "),
          off: item.status === "entered-in-error",
        }))}
      />
    </div>
  );
}
