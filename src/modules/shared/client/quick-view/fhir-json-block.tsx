"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { CheckIcon, CopyIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CodeBlock, CodeBlockActions, CodeBlockContent, CodeBlockHeader, CodeBlockTitle } from "@/components/ui/code-block";

/** A FHIR resource as formatted JSON with line numbers and a Copy button: the "FHIR JSON" view of a record. */
export function FhirJsonBlock({ json }: { json: string }) {
  const t = useTranslations("fhirForm.quickView");

  return (
    <CodeBlock className="h-full">
      <CodeBlockHeader>
        <CodeBlockTitle>{t("jsonTitle")}</CodeBlockTitle>
        <CodeBlockActions>
          <CopyButton value={json} />
        </CodeBlockActions>
      </CodeBlockHeader>
      <CodeBlockContent lineNumbers>{json}</CodeBlockContent>
    </CodeBlock>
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
