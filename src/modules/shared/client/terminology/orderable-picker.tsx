"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { ChevronsUpDownIcon, XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Spinner } from "@/components/ui/spinner";
import { matchesOrderable, type OrderableConcept } from "@/modules/shared/entities/terminology/orderable-services";
import { useOrderableServices } from "./use-orderable-services";

export interface OrderablePickerProps {
  /** The name now shown (the chosen test, or the text the doctor typed). */
  value: string;
  /** A test from the clinic's list, or just the text the doctor typed ("use as typed"). */
  onPick: (choice: { concept: OrderableConcept } | { text: string }) => void;
  onClear: () => void;
  id?: string;
  invalid?: boolean;
  disabled?: boolean;
}

/**
 * One box to find a test or a scan: type a name or a short word (LFT, USG, CBC) and pick from the clinic's list,
 * grouped by area. Anything not on the list can still be used as typed, so an unusual order is never blocked.
 */
export function OrderablePicker({ value, onPick, onClear, id, invalid, disabled }: OrderablePickerProps) {
  const t = useTranslations("orderable");
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const list = useOrderableServices(open);

  const shown = useMemo(() => (list.data?.concepts ?? []).filter((c) => matchesOrderable(c, text)), [list.data, text]);
  // The list arrives sorted group by group, so one pass makes the groups.
  const groups = useMemo(() => {
    const out: { id: string; items: OrderableConcept[] }[] = [];
    for (const c of shown) {
      const groupId = c.group ?? "";
      const last = out[out.length - 1];
      if (last && last.id === groupId) last.items.push(c);
      else out.push({ id: groupId, items: [c] });
    }
    return out;
  }, [shown]);

  const typed = text.trim();
  const exact = shown.some((c) => c.display.toLowerCase() === typed.toLowerCase());

  const close = () => {
    setOpen(false);
    setText("");
  };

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
              disabled={disabled}
              className="min-w-0 flex-1 justify-between font-normal"
            />
          }
        >
          <span className={value ? "truncate" : "truncate text-muted-foreground"}>{value || t("placeholder")}</span>
          <ChevronsUpDownIcon className="size-4 shrink-0 opacity-50" />
        </PopoverTrigger>
        {value && !disabled ? (
          <Button type="button" variant="ghost" size="icon" aria-label={t("clear")} onClick={onClear}>
            <XIcon />
          </Button>
        ) : null}
      </div>

      <PopoverContent align="start" className="w-(--anchor-width) min-w-72 p-0">
        <Command shouldFilter={false}>
          <CommandInput value={text} onValueChange={setText} placeholder={t("search")} />
          <CommandList>
            {list.isPending ? (
              <div className="flex items-center justify-center gap-2 p-4 text-sm text-muted-foreground">
                <Spinner /> {t("loading")}
              </div>
            ) : list.isError ? (
              <div role="alert" className="p-4 text-sm text-destructive">
                {t("error")}
              </div>
            ) : shown.length === 0 && !typed ? (
              <CommandEmpty>{t("empty")}</CommandEmpty>
            ) : (
              groups.map((group) => (
                <CommandGroup key={group.id} heading={group.id ? t(`groups.${group.id as "profiles"}`) : undefined}>
                  {group.items.map((concept) => (
                    <CommandItem
                      key={concept.code}
                      value={concept.code}
                      onSelect={() => {
                        onPick({ concept });
                        close();
                      }}
                    >
                      <div className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate">{concept.display}</span>
                        <span className="truncate text-xs text-muted-foreground">{concept.officialName}</span>
                      </div>
                    </CommandItem>
                  ))}
                </CommandGroup>
              ))
            )}
            {typed && !exact ? (
              <CommandGroup>
                <CommandItem
                  value="__typed__"
                  onSelect={() => {
                    onPick({ text: typed });
                    close();
                  }}
                >
                  {t("useTyped", { text: typed })}
                </CommandItem>
              </CommandGroup>
            ) : null}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
