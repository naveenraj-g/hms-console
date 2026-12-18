"use client";

import { useState } from "react";
import { PencilIcon, PlusIcon, SparklesIcon, XIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { ItemData, NoteItem, NoteKind } from "../../entities/note";
import { ItemForm } from "./item-form";

/** The line under an entry's name: its other fields, in the order the form shows them. */
const detailsOf = (data: ItemData): string =>
  Object.entries(data)
    .filter(([name]) => name !== "display" && name !== "note")
    .map(([, value]) => value)
    .join(" · ");

/** One kind of entry in the note (diagnoses, findings, tests or medicines): the list, adding, editing and removing. */
export function ItemsTab({
  kind,
  items,
  disabled,
  onAdd,
  onUpdate,
  onRemove,
}: {
  kind: NoteKind;
  items: NoteItem[];
  disabled?: boolean;
  onAdd: (kind: NoteKind, data: ItemData) => Promise<string | null>;
  onUpdate: (key: string, data: ItemData) => Promise<string | null>;
  onRemove: (key: string) => Promise<string | null>;
}) {
  const t = useTranslations("practitioner.consultation.items");
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-3">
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
      {problem ? (
        <p role="alert" className="text-sm text-destructive">
          {problem}
        </p>
      ) : null}
      {disabled ? null : adding ? (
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
      ) : (
        <Button type="button" variant="outline" className="self-start" onClick={() => setAdding(true)}>
          <PlusIcon aria-hidden="true" />
          {t(`add.${kind}`)}
        </Button>
      )}
    </div>
  );
}
