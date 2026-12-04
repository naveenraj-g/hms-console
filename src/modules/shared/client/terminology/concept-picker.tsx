"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { CheckIcon, ChevronsUpDownIcon, XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Spinner } from "@/components/ui/spinner";
import type { TerminologyConcept } from "@/modules/shared/entities/terminology";
import { useFieldConcepts } from "./use-field-concepts";

export interface ConceptPickerProps {
  resource: string;
  field: string;
  /** Currently selected concept (code + shown text), or undefined. */
  selected?: { code: string; display: string };
  onPick: (concept: TerminologyConcept | undefined) => void;
  id?: string;
  invalid?: boolean;
  describedBy?: string;
  placeholder?: string;
  disabled?: boolean;
}

/** Waits for typing to pause before the search text is used (the value lags the input by `delay` ms). */
function useDebounced(value: string, delay = 250) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

/**
 * A searchable list of the codes a FHIR field allows (see `useFieldConcepts`). The list is fetched only
 * once the popover opens. Search runs on the server, so a value set of any size works; "Show more" loads the next page.
 */
export function ConceptPicker({ resource, field, selected, onPick, id, invalid, describedBy, placeholder, disabled }: ConceptPickerProps) {
  const t = useTranslations("fhirForm.terminology");
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const query = useDebounced(text);
  const result = useFieldConcepts(resource, field, query, open);
  const concepts = result.data?.pages.flatMap((page) => page.concepts) ?? [];

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setText("");
      }}
    >
      <div className="flex gap-1">
        <PopoverTrigger
          render={
            <Button
              id={id}
              type="button"
              variant="outline"
              role="combobox"
              aria-expanded={open}
              aria-invalid={invalid}
              aria-describedby={describedBy}
              disabled={disabled}
              className="min-w-0 flex-1 justify-between font-normal"
            />
          }
        >
          <span className={selected ? "truncate" : "truncate text-muted-foreground"}>{selected ? selected.display || selected.code : (placeholder ?? t("placeholder"))}</span>
          <ChevronsUpDownIcon className="size-4 shrink-0 opacity-50" />
        </PopoverTrigger>
        {selected && !disabled ? (
          <Button type="button" variant="ghost" size="icon" aria-label={t("clear")} onClick={() => onPick(undefined)}>
            <XIcon />
          </Button>
        ) : null}
      </div>

      <PopoverContent align="start" className="w-(--anchor-width) min-w-64 p-0">
        {/* The server filters, so the list's own filtering is off. */}
        <Command shouldFilter={false}>
          <CommandInput value={text} onValueChange={setText} placeholder={t("search")} />
          <CommandList>
            {result.isPending ? (
              <div className="flex items-center justify-center gap-2 p-4 text-sm text-muted-foreground">
                <Spinner /> {t("loading")}
              </div>
            ) : result.isError ? (
              <div role="alert" className="p-4 text-sm text-destructive">
                {t("error")}
              </div>
            ) : concepts.length === 0 ? (
              <CommandEmpty>{t("empty")}</CommandEmpty>
            ) : (
              concepts.map((concept) => (
                <CommandItem
                  key={`${concept.system}|${concept.code}`}
                  value={`${concept.system}|${concept.code}`}
                  onSelect={() => {
                    onPick(concept);
                    setOpen(false);
                  }}
                >
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate">{concept.display}</span>
                    <span className="truncate text-xs text-muted-foreground">{concept.code}</span>
                  </div>
                  {selected?.code === concept.code ? <CheckIcon className="size-4" /> : null}
                </CommandItem>
              ))
            )}
            {result.hasNextPage ? (
              <div className="p-1">
                <Button type="button" variant="ghost" size="sm" className="w-full" disabled={result.isFetchingNextPage} onClick={() => result.fetchNextPage()}>
                  {result.isFetchingNextPage ? <Spinner /> : null} {t("more")}
                </Button>
              </div>
            ) : null}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
