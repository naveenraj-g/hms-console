"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  matchesOrderable,
  type OrderableConcept,
  type OrderableKind,
} from "@/modules/shared/entities/terminology/orderable-services";
import { useOrderableServices } from "./use-orderable-services";

const KINDS: OrderableKind[] = ["pathology", "imaging"];

/**
 * The clinic's tests and scans by area, with a tick box each. The doctor ticks what the patient needs (across both
 * tabs) and presses Add: every tick becomes one order. A test already ordered is shown ticked and cannot be ticked again.
 */
export function OrderableBrowseDialog({
  open,
  onOpenChange,
  orderedCodes,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** LOINC codes already in the note's orders. */
  orderedCodes: ReadonlySet<string>;
  /** Adds the ticked ones; answers with an error sentence to show, or null when it worked (the dialog then closes). */
  onConfirm: (concepts: OrderableConcept[]) => Promise<string | null>;
}) {
  const t = useTranslations("orderable");
  const list = useOrderableServices(open);
  const [picked, setPicked] = useState<Map<string, OrderableConcept>>(new Map());
  const [filter, setFilter] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const byKind = useMemo(() => {
    const out: Record<OrderableKind, { id: string; items: OrderableConcept[] }[]> = { pathology: [], imaging: [] };
    for (const c of list.data?.concepts ?? []) {
      if (!c.kind || !c.group || !matchesOrderable(c, filter)) continue;
      const groups = out[c.kind];
      const last = groups[groups.length - 1];
      if (last && last.id === c.group) last.items.push(c);
      else groups.push({ id: c.group, items: [c] });
    }
    return out;
  }, [list.data, filter]);

  const toggle = (concept: OrderableConcept, on: boolean) =>
    setPicked((current) => {
      const next = new Map(current);
      if (on) next.set(concept.code, concept);
      else next.delete(concept.code);
      return next;
    });

  const reset = () => {
    setPicked(new Map());
    setFilter("");
    setError(null);
  };

  const confirm = async () => {
    setBusy(true);
    const problem = await onConfirm([...picked.values()]);
    setBusy(false);
    setError(problem);
    if (!problem) {
      reset();
      onOpenChange(false);
    }
  };

  const countIn = (kind: OrderableKind) => [...picked.values()].filter((c) => c.kind === kind).length;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) reset();
        onOpenChange(next);
      }}
    >
      <DialogContent className="flex max-h-[85vh] flex-col gap-3 sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t("dialog.title")}</DialogTitle>
          <DialogDescription>{t("dialog.description")}</DialogDescription>
        </DialogHeader>

        <Input value={filter} onChange={(event) => setFilter(event.target.value)} placeholder={t("search")} aria-label={t("dialog.filter")} />

        {list.isPending ? (
          <div className="flex items-center justify-center gap-2 p-6 text-sm text-muted-foreground">
            <Spinner /> {t("loading")}
          </div>
        ) : list.isError ? (
          <p role="alert" className="p-4 text-sm text-destructive">
            {t("error")}
          </p>
        ) : (
          <Tabs defaultValue="pathology" className="min-h-0 flex-1">
            <TabsList>
              {KINDS.map((kind) => (
                <TabsTrigger key={kind} value={kind}>
                  {t(`kinds.${kind}`)}
                  {countIn(kind) > 0 ? <span className="ms-1.5 rounded-full bg-primary px-1.5 text-xs text-primary-foreground">{countIn(kind)}</span> : null}
                </TabsTrigger>
              ))}
            </TabsList>
            {KINDS.map((kind) => (
              <TabsContent key={kind} value={kind} className="mt-3 max-h-[45vh] overflow-y-auto pe-1">
                {byKind[kind].length === 0 ? <p className="p-2 text-sm text-muted-foreground">{t("empty")}</p> : null}
                <div className="flex flex-col gap-4">
                  {byKind[kind].map((group) => (
                    <section key={group.id} aria-label={t(`groups.${group.id as "profiles"}`)}>
                      <h3 className="mb-1.5 text-sm font-medium">{t(`groups.${group.id as "profiles"}`)}</h3>
                      <ul className="grid gap-1 sm:grid-cols-2">
                        {group.items.map((concept) => {
                          const ordered = orderedCodes.has(concept.code);
                          return (
                            <li key={concept.code}>
                              <label className="flex cursor-pointer items-start gap-2 rounded-md border p-2 text-sm has-disabled:cursor-not-allowed has-disabled:opacity-60">
                                <Checkbox
                                  className="mt-0.5"
                                  checked={ordered || picked.has(concept.code)}
                                  disabled={ordered}
                                  onCheckedChange={(on) => toggle(concept, on)}
                                />
                                <span className="min-w-0">
                                  <span className="block break-words">{concept.display}</span>
                                  {ordered ? <span className="block text-xs text-muted-foreground">{t("dialog.alreadyOrdered")}</span> : null}
                                </span>
                              </label>
                            </li>
                          );
                        })}
                      </ul>
                    </section>
                  ))}
                </div>
              </TabsContent>
            ))}
          </Tabs>
        )}

        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
        <DialogFooter className="items-center sm:justify-between">
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {picked.size === 0 ? t("dialog.none") : t("dialog.selected", { count: picked.size })}
          </p>
          <div className="flex gap-2">
            <Button type="button" variant="ghost" disabled={busy} onClick={() => onOpenChange(false)}>
              {t("dialog.cancel")}
            </Button>
            <Button type="button" disabled={busy || picked.size === 0} onClick={() => void confirm()}>
              {t("dialog.add", { count: picked.size })}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
