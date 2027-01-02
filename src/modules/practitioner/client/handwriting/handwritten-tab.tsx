"use client";

import { PenLineIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import type { HandwrittenPrescription } from "../../entities/handwriting";
import { HandwrittenCard } from "./handwritten-card";

/** Every page the doctor wrote by hand for this visit (prescriptions, notes, advice), with a button to write another. */
export function HandwrittenTab({ pages, onWrite, onEdit, onRemove, disabled }: { pages: HandwrittenPrescription[]; onWrite: () => void; onEdit: (page: HandwrittenPrescription) => void; onRemove: (id: string) => void; disabled?: boolean }) {
  const t = useTranslations("practitioner.consultation.handwriting");
  return (
    <div className="flex flex-col gap-3">
      <div>
        <Button type="button" variant="outline" disabled={disabled} onClick={onWrite}>
          <PenLineIcon aria-hidden="true" />
          {t("write")}
        </Button>
      </div>
      {pages.length === 0 ? <p className="text-sm text-muted-foreground">{t("empty")}</p> : null}
      {pages.map((page) => (
        <HandwrittenCard key={page.id} page={page} disabled={disabled} onEdit={() => onEdit(page)} onRemove={() => onRemove(page.id)} />
      ))}
    </div>
  );
}
