"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BED_STATES, countBeds, placedBeds, withAdmissions, type BedState, type PlacedBed, type Ward, type WardKind } from "../entities/admission";
import { admissionPaths } from "../entities/paths";
import { useRouter } from "@/i18n/navigation";
import { useAdmissionStore } from "./admission-store";
import { InpatientTable } from "./inpatient-table";
import { useAdmissionTime } from "./use-admission-time";
import { WardFilter } from "./ward-filter";
import { WardSection } from "./ward-section";

const SWATCH: Record<BedState, string> = { free: "border border-dashed border-primary", occupied: "bg-primary", cleaning: "bg-muted-foreground/30", closed: "bg-muted-foreground" };

/** Who is in the occupied bed that was pressed. */
function OccupantDialog({ place, now, onClose }: { place: PlacedBed; now: string; onClose: () => void }) {
  const t = useTranslations("admissions.board");
  const ta = useTranslations("admissions.admit");
  const time = useAdmissionTime();
  const occupant = place.bed.occupant!;
  const rows: [string, string][] = [
    [t("columns.ward"), `${place.ward.name}, ${place.room.name}`],
    [t("columns.doctor"), occupant.doctor],
    [t("columns.since"), `${time.dateTime(occupant.since)} (${time.stay(occupant.since, now)})`],
    [t("columns.type"), ta(`type.${occupant.type}`)],
    [t("columns.reason"), occupant.reason || "-"],
  ];

  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{occupant.patientName}</DialogTitle>
          <DialogDescription>{t("bed", { bed: place.bed.name })}</DialogDescription>
        </DialogHeader>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2">
          {rows.map(([label, value]) => (
            <div key={label} className="contents">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="min-w-0 font-medium break-words">{value}</dd>
            </div>
          ))}
        </dl>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            {t("close")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/**
 * The inpatient desk's starting screen: every bed by ward and room. A free bed starts an admission into it, an
 * occupied one shows who is there. The second tab lists the same patients as a table.
 */
export function BedBoard({ wards: initial, now }: { wards: Ward[]; now: string }) {
  const t = useTranslations("admissions.board");
  const router = useRouter();
  const admitted = useAdmissionStore((state) => state.admitted);
  const [kind, setKind] = useState<WardKind | "">("");
  const [openBedId, setOpenBedId] = useState("");

  const wards = withAdmissions(initial, admitted);
  const beds = placedBeds(wards);
  const count = countBeds(beds.map((place) => place.bed));
  const open = beds.find((place) => place.bed.id === openBedId && place.bed.occupant);
  // A patient admitted just now is later than the time the page was made.
  const clock = admitted.reduce((latest, item) => (Date.parse(item.period.start) > Date.parse(latest) ? item.period.start : latest), now);

  return (
    <div className="flex flex-col gap-4">
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {BED_STATES.map((state) => (
          <div key={state} className="rounded-xl border bg-card px-4 py-3">
            <dt className="flex items-center gap-2 text-sm text-muted-foreground">
              <span aria-hidden="true" className={`size-3 rounded-sm ${SWATCH[state]}`} />
              {t(`state.${state}`)}
            </dt>
            <dd className="text-2xl font-semibold tabular-nums">{count[state]}</dd>
          </div>
        ))}
      </dl>

      <Tabs defaultValue="beds">
        <TabsList>
          <TabsTrigger value="beds">{t("beds")}</TabsTrigger>
          <TabsTrigger value="inpatients">
            {t("inpatients")} ({count.occupied})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="beds" className="flex flex-col gap-4 pt-2">
          <WardFilter wards={wards} value={kind} onChange={setKind} />
          {wards
            .filter((ward) => !kind || ward.kind === kind)
            .map((ward) => (
              <WardSection
                key={ward.id}
                ward={ward}
                canSelect={(bed) => bed.state === "free" || bed.state === "occupied"}
                onBed={(bed) => (bed.state === "free" ? router.push(admissionPaths.admit(bed.id)) : setOpenBedId(bed.id))}
              />
            ))}
        </TabsContent>

        <TabsContent value="inpatients" className="pt-2">
          <InpatientTable wards={wards} now={clock} />
        </TabsContent>
      </Tabs>

      {open ? <OccupantDialog place={open} now={clock} onClose={() => setOpenBedId("")} /> : null}
    </div>
  );
}
