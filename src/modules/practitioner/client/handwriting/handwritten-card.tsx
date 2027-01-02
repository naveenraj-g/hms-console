"use client";

import { PencilLineIcon, Trash2Icon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { useDateTime } from "@/modules/shared/client/datetime/use-date-time";
import { PAGE_HEIGHT, type HandwrittenPrescription } from "../../entities/handwriting";

/**
 * A page the doctor wrote, shown in the Handwritten tab (prescriptions also in the Medicines tab): a small picture of the sheet (tap it to open and keep writing), when it
 * was written, and Edit and Remove. The page is not part of the patient record yet, and the card says so.
 */
export function HandwrittenCard({ page, onEdit, onRemove, disabled }: { page: HandwrittenPrescription; onEdit: () => void; onRemove: () => void; disabled?: boolean }) {
  const t = useTranslations("practitioner.consultation.handwriting");
  const clock = useDateTime();

  return (
    <section aria-label={t(`kinds.${page.kind}`)} className="flex gap-3 rounded-lg border bg-card p-3">
      <button type="button" onClick={onEdit} disabled={disabled} aria-label={t("edit")} className="w-24 shrink-0 overflow-hidden rounded-sm border bg-white shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-ring sm:w-28">
        {/* A data address made on this screen, not a remote image: nothing for next/image to optimise. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={page.images[0]} alt={t("cardAlt")} className="block max-h-44 w-full object-cover object-top" />
      </button>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <h3 className="font-medium">{t(`kinds.${page.kind}`)}</h3>
        <p className="text-sm text-muted-foreground">{t("written", { time: clock.dateTime(page.writtenAt) })}</p>
        {page.layout === "pages" && page.images.length > 1 ? <p className="text-sm text-muted-foreground">{t("pageCount", { count: page.images.length })}</p> : null}
        {page.layout === "long" && page.height > PAGE_HEIGHT ? <p className="text-sm text-muted-foreground">{t("layout.longPage")}</p> : null}
        <p className="text-sm text-muted-foreground">{t("notSaved")}</p>
        <div className="mt-auto flex gap-2 pt-1">
          <Button type="button" variant="outline" size="sm" disabled={disabled} onClick={onEdit}>
            <PencilLineIcon aria-hidden="true" />
            {t("edit")}
          </Button>
          <Button type="button" variant="ghost" size="sm" disabled={disabled} onClick={onRemove}>
            <Trash2Icon aria-hidden="true" />
            {t("remove")}
          </Button>
        </div>
      </div>
    </section>
  );
}
