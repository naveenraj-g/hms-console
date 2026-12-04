"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { PlusIcon, Trash2Icon } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * A repeatable group (identifiers, phone numbers, addresses, ...): each row in a bordered box with a remove
 * button, and one "Add" button below. Rows come from react-hook-form's `useFieldArray`; this only lays them out.
 */
export function RowList({
  rows,
  addLabel,
  onAdd,
  onRemove,
  children,
  emptyText,
}: {
  /** One stable key per row (the field array's `id`). */
  rows: { id: string }[];
  addLabel: string;
  onAdd: () => void;
  onRemove: (index: number) => void;
  /** Renders the inputs of row `index`. */
  children: (index: number) => ReactNode;
  emptyText?: string;
}) {
  const t = useTranslations("fhirForm.rows");

  return (
    <div className="space-y-3">
      {rows.length === 0 ? <p className="text-sm text-muted-foreground">{emptyText ?? t("empty")}</p> : null}
      {rows.map((row, index) => (
        <div key={row.id} className="relative rounded-lg border p-4 pe-12">
          {children(index)}
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="absolute end-2 top-2"
            aria-label={t("remove")}
            onClick={() => onRemove(index)}
          >
            <Trash2Icon />
          </Button>
        </div>
      ))}
      <Button type="button" variant="outline" size="sm" onClick={onAdd}>
        <PlusIcon /> {addLabel}
      </Button>
    </div>
  );
}
