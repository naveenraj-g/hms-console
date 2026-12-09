"use client";

import { useState } from "react";
import { PlusIcon, SearchIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Input } from "@/components/ui/input";

export interface CatalogOption {
  name: string;
  /** A short note beside the name: its code or kind. */
  hint?: string;
}

/**
 * Type to narrow the list and pick with one click. With `allowOther`, what was typed can be used as it is when the
 * list does not have it.
 */
export function CatalogPicker({ label, options, allowOther, onPick }: { label: string; options: CatalogOption[]; allowOther?: boolean; onPick: (name: string) => void }) {
  const t = useTranslations("practitioner.chart");
  const [typed, setTyped] = useState("");
  const search = typed.trim().toLowerCase();
  const matches = options.filter((option) => `${option.name} ${option.hint ?? ""}`.toLowerCase().includes(search));
  const other = allowOther && search && !options.some((option) => option.name.toLowerCase() === search);

  const pick = (name: string) => {
    onPick(name);
    setTyped("");
  };

  const item = "flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-sm outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50";

  return (
    <div className="flex flex-col gap-2">
      <div className="relative">
        <SearchIcon className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <Input value={typed} onChange={(event) => setTyped(event.target.value)} placeholder={label} aria-label={label} className="ps-8" />
      </div>
      <ul className="grid max-h-40 overflow-y-auto rounded-lg border p-1 sm:grid-cols-2">
        {matches.map((option) => (
          <li key={option.name}>
            <button type="button" onClick={() => pick(option.name)} className={item}>
              <span className="min-w-0 truncate">{option.name}</span>
              <span className="shrink-0 text-xs text-muted-foreground">{option.hint}</span>
            </button>
          </li>
        ))}
        {other ? (
          <li>
            <button type="button" onClick={() => pick(typed.trim())} className={item}>
              <span className="min-w-0 truncate font-medium">{t("addOther", { name: typed.trim() })}</span>
              <PlusIcon className="size-4 shrink-0" aria-hidden="true" />
            </button>
          </li>
        ) : null}
        {matches.length === 0 && !other ? <li className="px-2 py-1.5 text-sm text-muted-foreground">{t("noMatch")}</li> : null}
      </ul>
    </div>
  );
}
