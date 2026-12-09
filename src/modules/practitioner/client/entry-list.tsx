"use client";

import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface Entry {
  id: string;
  title: string;
  detail: string;
  badge?: ReactNode;
  /** Cancelled, stopped or entered in error: it stays on the list, struck through. */
  off: boolean;
  /** Can no longer be changed, so it offers no action. */
  locked?: boolean;
}

/** What has been recorded. Nothing is ever deleted: `action` marks an entry instead. */
export function EntryList({ entries, empty, action }: { entries: Entry[]; empty: string; action?: { label: string; run: (id: string) => void } }) {
  if (entries.length === 0) return <p className="rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">{empty}</p>;

  return (
    <ul className="divide-y rounded-lg border">
      {entries.map((entry) => (
        <li key={entry.id} className="flex items-center gap-3 px-3 py-2">
          <div className={cn("min-w-0 flex-1", entry.off && "text-muted-foreground")}>
            <p className={cn("font-medium break-words", entry.off && "line-through")}>{entry.title}</p>
            <p className="text-xs text-muted-foreground">{entry.detail}</p>
          </div>
          {entry.badge}
          {action && !entry.off && !entry.locked ? (
            <Button type="button" variant="ghost" size="sm" aria-label={`${action.label}: ${entry.title}`} onClick={() => action.run(entry.id)}>
              {action.label}
            </Button>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
