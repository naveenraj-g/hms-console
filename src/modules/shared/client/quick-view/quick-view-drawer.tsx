"use client";

import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { CheckIcon, CopyIcon } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { CodeBlock, CodeBlockActions, CodeBlockContent, CodeBlockHeader, CodeBlockTitle } from "@/components/ui/code-block";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { ActionError } from "@/modules/shared/entities/errors";
import { quickViewKeys } from "../query/keys";
import { ResizableSheet } from "./resizable-sheet";

interface QuickViewData<TEntity> {
  entity: TEntity;
  fhir: Record<string, unknown>;
}

async function fetchRecord<TEntity>(endpoint: string, signal: AbortSignal): Promise<QuickViewData<TEntity>> {
  const response = await fetch(endpoint, { signal });
  if (!response.ok) throw (await response.json().catch(() => ({ code: "NETWORK" }))) as ActionError;
  return response.json();
}

/**
 * A drawer with one record of a resource, opened from a table row: a "Details" tab (read-only, laid out by the
 * resource's own `render`) and a "FHIR JSON" tab (the record as FHIR). The record is read from `endpoint` when the
 * drawer opens, so it is always current. The drawer can be resized (see `ResizableSheet`).
 */
export function QuickViewDrawer<TEntity>({
  open,
  onOpenChange,
  endpoint,
  title,
  reference,
  render,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** GET route that returns `{ entity, fhir }`. */
  endpoint: string;
  title: string;
  /** The FHIR reference shown under the title, e.g. "Location/123". */
  reference: string;
  render: (entity: TEntity) => ReactNode;
}) {
  const t = useTranslations("fhirForm.quickView");
  const query = useQuery<QuickViewData<TEntity>, ActionError>({
    queryKey: quickViewKeys.record(endpoint),
    queryFn: ({ signal }) => fetchRecord<TEntity>(endpoint, signal),
    enabled: open,
  });
  const json = query.data ? JSON.stringify(query.data.fhir, null, 2) : "";

  return (
    <ResizableSheet open={open} onOpenChange={onOpenChange} title={title} description={reference} resizeLabel={t("resize")}>
      <Tabs defaultValue="details" className="flex min-h-0 flex-1 flex-col gap-0">
        <TabsList variant="line" className="w-full justify-start rounded-none border-b px-4">
          <TabsTrigger value="details">{t("details")}</TabsTrigger>
          <TabsTrigger value="json">{t("json")}</TabsTrigger>
        </TabsList>

        {query.isPending ? (
          <div className="space-y-3 p-4" aria-busy="true" aria-label={t("loading")}>
            <Skeleton className="h-5 w-1/3" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        ) : query.isError ? (
          <div role="alert" className="space-y-3 p-4 text-sm">
            <p className="text-destructive">{t("error")}</p>
            <Button type="button" variant="outline" size="sm" onClick={() => query.refetch()}>
              {t("retry")}
            </Button>
          </div>
        ) : (
          <>
            <TabsContent value="details" className="@container min-h-0 flex-1 overflow-y-auto p-4">
              {render(query.data.entity)}
            </TabsContent>
            <TabsContent value="json" className="min-h-0 flex-1 overflow-hidden p-4">
              <CodeBlock className="h-full">
                <CodeBlockHeader>
                  <CodeBlockTitle>{t("jsonTitle")}</CodeBlockTitle>
                  <CodeBlockActions>
                    <CopyButton value={json} />
                  </CodeBlockActions>
                </CodeBlockHeader>
                <CodeBlockContent lineNumbers>{json}</CodeBlockContent>
              </CodeBlock>
            </TabsContent>
          </>
        )}
      </Tabs>
    </ResizableSheet>
  );
}

/** Copies the JSON; the label switches to "Copied" for a moment (and is announced). */
function CopyButton({ value }: { value: string }) {
  const t = useTranslations("fhirForm.quickView");
  const [copied, setCopied] = useState(false);

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => {
          navigator.clipboard
            .writeText(value)
            .then(() => {
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            })
            .catch(() => {});
        }}
      >
        {copied ? <CheckIcon /> : <CopyIcon />}
        {copied ? t("copied") : t("copy")}
      </Button>
      <span aria-live="polite" className="sr-only">
        {copied ? t("copied") : ""}
      </span>
    </>
  );
}
