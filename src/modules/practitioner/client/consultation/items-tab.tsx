"use client";

import { useState } from "react";
import { ChevronDownIcon, ListChecksIcon, PencilIcon, PlusIcon, SparklesIcon, XIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { OrderableBrowseDialog } from "@/modules/shared/client/terminology/orderable-browse-dialog";
import { orderableCategory, type OrderableConcept } from "@/modules/shared/entities/terminology/orderable-services";
import type { ItemData, NoteItem, NoteKind } from "../../entities/note";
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

/** One kind of entry in the note (diagnoses, findings, tests or medicines): the list, adding, editing and removing. */
export function ItemsTab({
  kind,
  items,
  suggestions,
  disabled,
  onAdd,
  onUpdate,
  onRemove,
  onReview,
}: {
  kind: NoteKind;
  items: NoteItem[];
  /** What the AI suggested for this kind and the doctor has not decided on yet. */
  suggestions: NoteItem[];
  disabled?: boolean;
  onAdd: (kind: NoteKind, data: ItemData) => Promise<string | null>;
  onUpdate: (key: string, data: ItemData) => Promise<string | null>;
  onRemove: (key: string) => Promise<string | null>;
  /** Adds (confirms) or dismisses (rejects) one suggestion. */
  onReview: (key: string, state: "confirmed" | "rejected") => Promise<string | null>;
}) {
  const t = useTranslations("practitioner.consultation.items");
  const ai = useTranslations("practitioner.consultation.ai");
  const orderable = useTranslations("orderable");
  const medicineDetails = useMedicineDetails();
  // A medicine's line is built from its numbers; the other kinds list their fields.
  const detailsOf = (data: ItemData) => (kind === "medication_request" ? medicineDetails(data) : fieldsLine(data));
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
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
          {adding ? null : (
            <Button type="button" variant="outline" disabled={disabled} onClick={() => setAdding(true)}>
              <PlusIcon aria-hidden="true" />
              {t(`add.${kind}`)}
            </Button>
          )}
          {kind === "service_request" && !adding ? (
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
      {items.length === 0 && !adding ? <p className="text-sm text-muted-foreground">{t(`empty.${kind}`)}</p> : null}
      <ul className="flex flex-col gap-2">
        {items.map((item) => (
          <li key={item.key} className="rounded-lg border bg-card p-3">
            {editing === item.key ? (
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
                    <span className="break-words">{item.data.display}</span>
                    {item.origin === "ai" ? (
                      <Badge variant="secondary">
                        <SparklesIcon aria-hidden="true" />
                        {t("fromAi")}
                      </Badge>
                    ) : null}
                    {item.inRecord ? <Badge variant="outline">{t("inRecord")}</Badge> : null}
                  </p>
                  {detailsOf(item.data) ? <p className="text-sm text-muted-foreground break-words">{detailsOf(item.data)}</p> : null}
                  {item.data.note ? <p className="text-sm break-words">{item.data.note}</p> : null}
                </div>
                {disabled ? null : (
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
