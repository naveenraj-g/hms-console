"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { ChevronsUpDownIcon, XIcon } from "lucide-react";
import { useController, type Control, type FieldPath, type FieldValues } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Spinner } from "@/components/ui/spinner";
import { useErrorText } from "@/modules/shared/client/forms";
import { referenceKeys } from "@/modules/shared/client/query/keys";
import type { ActionError } from "@/modules/shared/entities/errors";

/** One search result of a reference endpoint: the FHIR reference ("Organization/123") and its name. */
interface ReferenceOption {
  reference: string;
  name: string;
}

async function search(endpoint: string, q: string, params: Record<string, string>, signal: AbortSignal): Promise<ReferenceOption[]> {
  const response = await fetch(`${endpoint}?${new URLSearchParams({ q, ...params })}`, { signal });
  if (!response.ok) throw (await response.json().catch(() => ({ code: "NETWORK" }))) as ActionError;
  return ((await response.json()) as { items: ReferenceOption[] }).items;
}

/**
 * A FHIR Reference field: choose another record by searching its name. The form holds `{ reference,
 * display }` under `name`. `endpoint` is a GET route returning `{ items: [{ reference, name }] }` for `?q=`.
 * Reusable for any resource that points at another (parent organization, location, practitioner).
 */
export function ReferenceField<T extends FieldValues>({
  control,
  name,
  label,
  description,
  endpoint,
  excludeReference,
  params,
  leading,
}: {
  control: Control<T>;
  name: string;
  label: ReactNode;
  description?: ReactNode;
  endpoint: string;
  /** A reference that must not be offered (a record cannot be its own parent). */
  excludeReference?: string;
  /** More query parameters for the endpoint (for example the record being edited, so it and what is inside it are left out). */
  params?: Record<string, string>;
  /** Something shown to the left of the picker, for example the choice of which kind of record to search. */
  leading?: ReactNode;
}) {
  const t = useTranslations("fhirForm.reference");
  const text = useErrorText();
  const reference = useController({ control, name: `${name}.reference` as FieldPath<T> });
  const display = useController({ control, name: `${name}.display` as FieldPath<T> });
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [q, setQ] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setQ(typed), 250);
    return () => clearTimeout(timer);
  }, [typed]);

  const results = useQuery({ queryKey: referenceKeys.search(endpoint, q, params), queryFn: ({ signal }) => search(endpoint, q, params ?? {}, signal), enabled: open });
  const options = (results.data ?? []).filter((option) => option.reference !== excludeReference);

  const id = `field-${`${name}.reference`.replace(/\./g, "-")}`;
  const message = text.field(reference.fieldState.error?.message);
  const current = reference.field.value as string;
  const shown = (display.field.value as string) || current;

  return (
    <Field data-invalid={reference.fieldState.invalid || undefined}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Popover
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) setTyped("");
        }}
      >
        <div className="flex gap-1">
          {leading}
          <PopoverTrigger
            render={
              <Button id={id} type="button" variant="outline" role="combobox" aria-expanded={open} aria-invalid={reference.fieldState.invalid} aria-describedby={message ? `${id}-error` : undefined} className="min-w-0 flex-1 justify-between font-normal" />
            }
          >
            <span className={current ? "truncate" : "truncate text-muted-foreground"}>{current ? shown : t("none")}</span>
            <ChevronsUpDownIcon className="size-4 shrink-0 opacity-50" />
          </PopoverTrigger>
          {current ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={t("clear")}
              onClick={() => {
                reference.field.onChange("");
                display.field.onChange("");
              }}
            >
              <XIcon />
            </Button>
          ) : null}
        </div>
        <PopoverContent align="start" className="w-(--anchor-width) min-w-64 p-0">
          <Command shouldFilter={false}>
            <CommandInput value={typed} onValueChange={setTyped} placeholder={t("select")} />
            <CommandList>
              {results.isPending ? (
                <div className="flex items-center justify-center gap-2 p-4 text-sm text-muted-foreground">
                  <Spinner /> {t("searching")}
                </div>
              ) : results.isError ? (
                <div role="alert" className="p-4 text-sm text-destructive">
                  {t("error")}
                </div>
              ) : options.length === 0 ? (
                <CommandEmpty>{t("empty")}</CommandEmpty>
              ) : (
                options.map((option) => (
                  <CommandItem
                    key={option.reference}
                    value={option.reference}
                    onSelect={() => {
                      reference.field.onChange(option.reference);
                      display.field.onChange(option.name);
                      setOpen(false);
                    }}
                  >
                    {option.name}
                  </CommandItem>
                ))
              )}
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      {description ? <FieldDescription>{description}</FieldDescription> : null}
      {message ? <FieldError id={`${id}-error`} errors={[{ message }]} /> : null}
    </Field>
  );
}
