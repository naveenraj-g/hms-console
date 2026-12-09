"use client";

import { BedDoubleIcon, CheckIcon, SparklesIcon, WrenchIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { countBeds, type Bed, type BedState, type Room, type Ward } from "../entities/admission";

const STATE_ICON = { free: BedDoubleIcon, occupied: BedDoubleIcon, cleaning: SparklesIcon, closed: WrenchIcon };

/** Each state differs in border and fill as well as words, so it does not depend on colour alone. */
const STATE_STYLE: Record<BedState, string> = {
  free: "border-dashed border-primary/50 bg-card",
  occupied: "border-primary/30 bg-primary/10",
  cleaning: "border-border bg-[repeating-linear-gradient(135deg,transparent_0_6px,var(--muted)_6px_12px)]",
  closed: "border-border bg-muted text-muted-foreground",
};

/** One bed, drawn with its headboard at the top. */
function BedTile({ bed, selected, disabled, onSelect }: { bed: Bed; selected: boolean; disabled: boolean; onSelect: () => void }) {
  const t = useTranslations("admissions.board");
  const Icon = selected ? CheckIcon : STATE_ICON[bed.state];
  const line = bed.occupant?.patientName ?? t(`state.${bed.state}`);

  return (
    <button
      type="button"
      disabled={disabled}
      aria-pressed={selected}
      aria-label={`${bed.name}, ${line}`}
      onClick={onSelect}
      className={cn(
        "flex h-20 w-full flex-col overflow-hidden rounded-t-lg rounded-b-md border text-left outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
        STATE_STYLE[bed.state],
        !disabled && "hover:border-primary",
        disabled && "cursor-default",
        selected && "border-solid border-primary bg-primary text-primary-foreground",
      )}
    >
      <span aria-hidden="true" className={cn("h-1.5 w-full", bed.state === "occupied" ? "bg-primary" : bed.state === "free" ? "bg-primary/40" : "bg-muted-foreground/30", selected && "bg-primary-foreground/60")} />
      <span className="flex flex-1 flex-col justify-between px-2 py-1.5">
        <span className="flex items-center justify-between gap-1 text-sm font-semibold">
          {bed.name}
          <Icon className="size-3.5 shrink-0 opacity-70" aria-hidden="true" />
        </span>
        <span className={cn("truncate text-xs", !bed.occupant && !selected && "text-muted-foreground")}>{line}</span>
      </span>
    </button>
  );
}

/** A ward with its rooms and beds. `canSelect` decides which beds can be pressed. */
export function WardSection({
  ward,
  selectedBedId,
  canSelect,
  onBed,
}: {
  ward: Ward;
  selectedBedId?: string;
  canSelect: (bed: Bed) => boolean;
  onBed: (bed: Bed, room: Room) => void;
}) {
  const t = useTranslations("admissions.board");
  const beds = ward.rooms.flatMap((room) => room.beds);
  const count = countBeds(beds);

  return (
    <section aria-label={ward.name} className="rounded-xl border bg-card">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3">
        <div>
          <h3 className="font-semibold">{ward.name}</h3>
          <p className="text-xs text-muted-foreground">{ward.place}</p>
        </div>
        <div className="flex items-center gap-2">
          {ward.gender ? <Badge variant="outline">{t(`gender.${ward.gender}`)}</Badge> : null}
          <Badge variant={count.free ? "default" : "secondary"}>{t("freeOf", { free: count.free, total: beds.length })}</Badge>
        </div>
      </header>
      <div className="flex flex-wrap gap-4 p-4">
        {ward.rooms.map((room) => (
          <div key={room.id} className="flex min-w-28 flex-col gap-1.5" style={{ flexGrow: room.beds.length, flexBasis: `${Math.min(room.beds.length, 6) * 7}rem` }}>
            <p className="text-xs font-medium text-muted-foreground">{room.name}</p>
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))] gap-2">
              {room.beds.map((bed) => (
                <li key={bed.id}>
                  <BedTile bed={bed} selected={bed.id === selectedBedId} disabled={!canSelect(bed)} onSelect={() => onBed(bed, room)} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
