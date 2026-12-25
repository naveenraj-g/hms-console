"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { ChevronsUpDownIcon, XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Spinner } from "@/components/ui/spinner";
import { matchesMedication, sortMedications, type MedicationConcept } from "@/modules/shared/entities/terminology/medications";
import { useMedications } from "./use-medications";

/** How many matches are drawn at once; a longer list is narrowed by typing more. */
const SHOWN = 40;

export interface MedicationPickerProps {
  /** The name now shown (the chosen medicine, or the text the doctor typed). */
  value: string;
  /** A medicine from the clinic's list, or just the text the doctor typed ("use as typed"). */
  onPick: (choice: { medicine: MedicationConcept } | { text: string }) => void;
  onClear: () => void;
  id?: string;
  invalid?: boolean;
  disabled?: boolean;
}

/**
 * One box to find a medicine: type a name, a brand (Pantocid, Udiliv) or what it is for (acidity) and pick from the
 * clinic's list. Anything not on the list can still be used as typed, so an unusual prescription is never blocked.
 */
export function MedicationPicker({ value, onPick, onClear, id, invalid, disabled }: MedicationPickerProps) {
  const t = useTranslations("medications");
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const list = useMedications(open);

  const matches = useMemo(
    () => sortMedications((list.data?.concepts ?? []).filter((medicine) => matchesMedication(medicine, text)), text),
    [list.data, text],
  );
  // With nothing typed the whole list is shown under its group headings (it arrives in group order, so one pass makes
  // the groups). Once the doctor types, the best matches come first, in one list.
  const searching = text.trim() !== "";
  const shown = searching ? matches.slice(0, SHOWN) : matches;
  const groups = useMemo(() => {
    const out: { id: string; items: MedicationConcept[] }[] = [];
    for (const medicine of searching ? [] : matches) {
      const groupId = medicine.group ?? "";
      const last = out[out.length - 1];
      if (last && last.id === groupId) last.items.push(medicine);
      else out.push({ id: groupId, items: [medicine] });
    }
    return out;
  }, [matches, searching]);

  const typed = text.trim();
  const exact = matches.some((medicine) => medicine.name.toLowerCase() === typed.toLowerCase());

  const close = () => {
    setOpen(false);
    setText("");
  };
  const pick = (medicine: MedicationConcept) => {
    onPick({ medicine });
    close();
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

      <PopoverContent align="start" className="w-(--anchor-width) min-w-80 p-0">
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
            ) : searching ? (
              <CommandGroup>
                {shown.map((medicine) => (
                  <MedicineRow key={`${medicine.system}|${medicine.code}`} medicine={medicine} onPick={pick} />
                ))}
                {matches.length > shown.length ? (
                  <p className="px-2 py-1.5 text-xs text-muted-foreground">{t("more", { count: matches.length - shown.length })}</p>
                ) : null}
              </CommandGroup>
            ) : (
              groups.map((group) => (
                <CommandGroup key={group.id} heading={group.id ? t(`groups.${group.id as "acidAndStomach"}`) : undefined}>
                  {group.items.map((medicine) => (
                    <MedicineRow key={`${medicine.system}|${medicine.code}`} medicine={medicine} onPick={pick} />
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

function MedicineRow({ medicine, onPick }: { medicine: MedicationConcept; onPick: (medicine: MedicationConcept) => void }) {
  return (
    <CommandItem value={`${medicine.system}|${medicine.code}`} onSelect={() => onPick(medicine)}>
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate">{medicine.name}</span>
        {medicine.brands.length > 0 ? <span className="truncate text-xs text-muted-foreground">{medicine.brands.join(", ")}</span> : null}
      </div>
    </CommandItem>
  );
}
