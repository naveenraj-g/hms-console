"use client";
// React Compiler caches a component when its props are unchanged. The column / row / table objects
// below are stable but their getters return new values, so opt out or the UI shows stale state.
"use no memo";

import { CheckIcon, PlusCircleIcon } from "lucide-react";
import type { Column, RowData } from "@tanstack/react-table";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import type { DataTableFeatures } from "./features";
import type { Option } from "./types";

/**
 * The multi-select control: a button and a list of options. `selected` is the chosen values, `onChange` gets the new list
 * (empty clears it). It owns no state, so the state can be a column filter (client tables) or the address (server pages).
 */
export function FacetedFilter({
  title,
  options,
  display = "labels",
  selected: chosen,
  onChange,
}: {
  /** Already translated, e.g. "Status". */
  title: string;
  options: Option[];
  /** "labels": show the chosen names. "count": show only how many are chosen. */
  display?: "labels" | "count";
  selected: string[];
  onChange: (next: string[]) => void;
}) {
  const t = useTranslations("table.filter");
  const selected = new Set(chosen);

  function toggle(value: string) {
    const next = new Set(selected);
    if (next.has(value)) next.delete(value);
    else next.add(value);
    onChange([...next]);
  }

  return (
    <Popover>
      <PopoverTrigger render={<Button variant="outline" size="sm" className="border-dashed" />}>
        <PlusCircleIcon data-icon="inline-start" />
        {title}
        {selected.size > 0 && (
          <>
            <span aria-hidden="true" className="mx-1 h-4 w-px bg-border" />
            {/* Small screens, and "count" mode everywhere, show just the number. */}
            <Badge variant="secondary" className={cn(display === "labels" && "lg:hidden")}>
              {selected.size}
              <span className="sr-only">{t("selected", { count: selected.size })}</span>
            </Badge>
            {display === "labels" && (
              <span className="hidden gap-1 lg:flex">
                {selected.size > 2 ? (
                  <Badge variant="secondary">{t("selected", { count: selected.size })}</Badge>
                ) : (
                  options
                    .filter((option) => selected.has(option.value))
                    .map((option) => (
                      <Badge key={option.value} variant="secondary">
                        {option.label}
                      </Badge>
                    ))
                )}
              </span>
            )}
          </>
        )}
      </PopoverTrigger>
      <PopoverContent className="w-56 p-0" align="start">
        <Command>
          <CommandInput placeholder={t("searchIn", { label: title })} />
          <CommandList>
            <CommandEmpty>{t("none")}</CommandEmpty>
            <CommandGroup>
              {options.map((option) => {
                const isSelected = selected.has(option.value);
                return (
                  <CommandItem key={option.value} value={option.label} onSelect={() => toggle(option.value)}>
                    <span
                      aria-hidden="true"
                      className={cn(
                        "flex size-4 items-center justify-center rounded-sm border border-primary",
                        isSelected ? "bg-primary text-primary-foreground" : "opacity-50",
                      )}
                    >
                      {isSelected && <CheckIcon className="size-3" />}
                    </span>
                    {option.icon && <option.icon className="size-4 text-muted-foreground" />}
                    <span>{option.label}</span>
                  </CommandItem>
                );
              })}
            </CommandGroup>
            {selected.size > 0 && (
              <>
                <CommandSeparator />
                <CommandGroup>
                  <CommandItem onSelect={() => onChange([])} className="justify-center">
                    {t("clear")}
                  </CommandItem>
                </CommandGroup>
              </>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

/** The multi-select filter of a column whose state lives in the table: `string[]` in the column filter state. */
export function DataTableFacetedFilter<TData extends RowData, TValue>({
  column,
  title,
  options,
  display,
}: {
  column: Column<DataTableFeatures, TData, TValue>;
  title: string;
  options: Option[];
  display?: "labels" | "count";
}) {
  return (
    <FacetedFilter
      title={title}
      options={options}
      display={display}
      selected={(column.getFilterValue() as string[] | undefined) ?? []}
      onChange={(next) => column.setFilterValue(next.length ? next : undefined)}
    />
  );
}
