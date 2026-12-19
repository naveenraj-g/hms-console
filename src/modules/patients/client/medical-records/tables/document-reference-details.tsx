"use client";

import { useFormatter, useTranslations } from "next-intl";
import { DownloadIcon, ExternalLinkIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { humanizeCode } from "@/modules/shared/entities/humanize";
import { MEGABYTE } from "@/modules/shared/entities/files";
import {
  ViewConcept,
  ViewConcepts,
  ViewField,
  ViewGrid,
  ViewIdentifier,
  ViewIdentifiers,
  ViewList,
  ViewPeriod,
  ViewReference,
  ViewReferences,
  ViewSection,
  ViewWhen,
} from "@/modules/shared/client/quick-view";
import { isFileId } from "../../../entities/medical-record";
import type { DocumentReference } from "../../../entities/document-reference";

/** The read-only view of a medical record: what it is, who it is about, and its files with links to open or download each. */
export function DocumentReferenceDetails({ document }: { document: DocumentReference }) {
  const t = useTranslations("patients.medicalRecords.details");
  const tf = useTranslations("files");
  const format = useFormatter();
  const size = (bytes: string) => {
    const value = Number(bytes);
    if (!Number.isFinite(value) || value <= 0) return "";
    return value >= MEGABYTE ? tf("megabytes", { value: format.number(value / MEGABYTE, { maximumFractionDigits: 1 }) }) : tf("kilobytes", { value: format.number(Math.max(1, Math.round(value / 1024))) });
  };
  const link = `/api/patients/document-references/${document.id}/file`;

  return (
    <div>
      <ViewSection title={t("record")}>
        <ViewGrid>
          <ViewField label={t("type")}>
            <ViewConcept value={document.type} />
          </ViewField>
          <ViewField label={t("statusLabel")}>{humanizeCode(document.status)}</ViewField>
          <ViewField label={t("subject")}>
            <ViewReference value={document.subject} />
          </ViewField>
          <ViewField label={t("added")}>{document.date ? <ViewWhen value={document.date} /> : null}</ViewField>
          <ViewField label={t("description")} wide>
            {document.description ? <span className="whitespace-pre-line">{document.description}</span> : null}
          </ViewField>
          <ViewField label={t("categories")} wide>
            <ViewConcepts values={document.categories} />
          </ViewField>
        </ViewGrid>
      </ViewSection>
      <ViewSection title={t("files")}>
        <ViewList
          items={document.content.map((entry, index) => (
            <div key={index} className="space-y-2 rounded-md border p-3">
              <div className="font-medium wrap-break-word">{entry.attachment.title || t("untitled")}</div>
              <div className="text-xs text-muted-foreground">
                {[entry.attachment.contentType, size(entry.attachment.size)].filter(Boolean).join(" · ")}
                {entry.attachment.creation ? (
                  <>
                    {" · "}
                    {t("madeOn")} <ViewWhen value={entry.attachment.creation} />
                  </>
                ) : null}
              </div>
              {isFileId(entry.attachment.url) ? (
                <div className="flex gap-2">
                  <a href={`${link}?index=${index}&disposition=inline`} target="_blank" rel="noopener noreferrer" className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
                    <ExternalLinkIcon /> {t("open")}
                  </a>
                  <a href={`${link}?index=${index}&disposition=attachment`} className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
                    <DownloadIcon /> {t("download")}
                  </a>
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">{t("noStoredFile")}</p>
              )}
            </div>
          ))}
        />
      </ViewSection>
      <ViewSection title={t("more")}>
        <ViewGrid>
          <ViewField label={t("authors")} wide>
            <ViewReferences values={document.authors} />
          </ViewField>
          <ViewField label={t("custodian")}>
            <ViewReference value={document.custodian} />
          </ViewField>
          <ViewField label={t("authenticator")}>
            <ViewReference value={document.authenticator} />
          </ViewField>
          <ViewField label={t("masterIdentifier")} wide>
            {document.masterIdentifier.value ? <ViewIdentifier value={document.masterIdentifier} /> : null}
          </ViewField>
          <ViewField label={t("identifiers")} wide>
            <ViewIdentifiers values={document.identifiers} />
          </ViewField>
          <ViewField label={t("securityLabels")} wide>
            <ViewConcepts values={document.securityLabels} />
          </ViewField>
          <ViewField label={t("context")} wide>
            <ViewPeriod value={document.context.period} />
          </ViewField>
        </ViewGrid>
      </ViewSection>
    </div>
  );
}
