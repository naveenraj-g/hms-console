"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { TriangleAlertIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import {
  ADMISSION_TYPES,
  ADMIT_SOURCES,
  DIETS,
  buildAdmission,
  placedBeds,
  withAdmissions,
  type AdmissionType,
  type AdmitSource,
  type AttendingDoctor,
  type Diet,
  type Ward,
  type WardKind,
} from "../entities/admission";
import { admissionPaths } from "../entities/paths";
import { useAdmissionStore } from "./admission-store";
import { PatientPicker, usePatientFacts, type PickedPatient } from "./patient-picker";
import { useAdmissionTime } from "./use-admission-time";
import { WardFilter } from "./ward-filter";
import { WardSection } from "./ward-section";

/** The id and start of a new admission, read from the clock when it is made. */
const newStamp = () => ({ id: `demo-enc-${Date.now()}`, start: new Date().toISOString() });

function Step({ number, title, children }: { number: number; title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h3 className="flex items-center gap-2 font-semibold">
        <span aria-hidden="true" className="flex size-6 items-center justify-center rounded-full bg-primary text-xs text-primary-foreground">
          {number}
        </span>
        {title}
      </h3>
      {children}
    </section>
  );
}

/**
 * Admit a patient on one screen: who, which bed, under which doctor. The summary beside it fills in as choices are
 * made; the admission is dated at the moment it is confirmed. The patient is live data, the rest is sample data.
 */
export function AdmissionWorkspace({ wards: initial, doctors, initialBedId, now }: { wards: Ward[]; doctors: AttendingDoctor[]; initialBedId: string; now: string }) {
  const t = useTranslations("admissions.admit");
  const router = useRouter();
  const time = useAdmissionTime();
  const admitted = useAdmissionStore((state) => state.admitted);
  const add = useAdmissionStore((state) => state.add);

  const [patient, setPatient] = useState<PickedPatient | null>(null);
  const [bedId, setBedId] = useState(initialBedId);
  const [kind, setKind] = useState<WardKind | "">(() => placedBeds(initial).find((place) => place.bed.id === initialBedId)?.ward.kind ?? "");
  const [doctorId, setDoctorId] = useState("");
  const [type, setType] = useState<AdmissionType>("EL");
  const [source, setSource] = useState<AdmitSource>("outp");
  const [diet, setDiet] = useState<Diet>("");
  const [reason, setReason] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [clock, setClock] = useState(now);

  useEffect(() => {
    const tick = () => setClock(new Date().toISOString());
    const first = setTimeout(tick, 0);
    const timer = setInterval(tick, 30_000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, []);

  const facts = usePatientFacts(patient?.id).data;
  const wards = withAdmissions(initial, admitted);
  const place = placedBeds(wards).find((item) => item.bed.id === bedId && item.bed.state === "free") ?? null;
  const doctor = doctors.find((item) => item.id === doctorId) ?? null;
  const already = patient ? placedBeds(wards).find((item) => item.bed.occupant?.patientId === patient.id) : undefined;

  // What stops the admission, and what only needs a second look.
  const blocked = facts?.deceased ? t("deceased") : already ? t("alreadyAdmitted", { bed: already.bed.name }) : "";
  const warning = place?.ward.gender && facts?.gender && facts.gender !== place.ward.gender ? t("genderMismatch") : "";
  const ready = patient && facts && place && doctor && !blocked;

  const rows: [string, string][] = [
    [t("summary.patient"), patient?.name ?? ""],
    [t("summary.ward"), place ? `${place.ward.name}, ${place.room.name}` : ""],
    [t("summary.bed"), place?.bed.name ?? ""],
    [t("summary.doctor"), doctor?.name ?? ""],
    [t("summary.type"), t(`type.${type}`)],
    [t("summary.when"), time.dateTime(clock)],
  ];

  const confirm = () => {
    if (!patient || !place || !doctor) return;
    add(buildAdmission({ ...newStamp(), patient, doctor, place, type, source, diet, reason }));
    setConfirming(false);
    toast.add({ type: "success", title: t("admitted"), description: t("admittedDetail", { patient: patient.name, bed: place.bed.name }) });
    router.push(admissionPaths.board);
  };

  const details = (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
      {rows.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className={cn("min-w-0 break-words", value ? "font-medium" : "text-muted-foreground")}>{value || t("summary.notChosen")}</dd>
        </div>
      ))}
    </dl>
  );

  return (
    <div className="@container/admit">
      <div className="grid items-start gap-6 @min-[48rem]/admit:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="flex min-w-0 flex-col gap-8">
          <Step number={1} title={t("steps.patient")}>
            <PatientPicker patient={patient} onChange={setPatient} />
          </Step>

          <Step number={2} title={t("steps.bed")}>
            <WardFilter wards={wards} value={kind} onChange={setKind} />
            {wards
              .filter((ward) => !kind || ward.kind === kind)
              .map((ward) => (
                <WardSection key={ward.id} ward={ward} selectedBedId={place?.bed.id} canSelect={(bed) => bed.state === "free"} onBed={(bed) => setBedId(bed.id)} />
              ))}
          </Step>

          <Step number={3} title={t("steps.details")}>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="flex flex-col gap-1.5 text-sm font-medium">
                {t("doctor")}
                <NativeSelect value={doctorId} onChange={(event) => setDoctorId(event.target.value)} className="w-full font-normal">
                  <NativeSelectOption value="">{t("chooseDoctor")}</NativeSelectOption>
                  {doctors.map((item) => (
                    <NativeSelectOption key={item.id} value={item.id}>
                      {item.name} ({item.specialty})
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </label>
              <label className="flex flex-col gap-1.5 text-sm font-medium">
                {t("admissionType")}
                <NativeSelect value={type} onChange={(event) => setType(event.target.value as AdmissionType)} className="w-full font-normal">
                  {ADMISSION_TYPES.map((value) => (
                    <NativeSelectOption key={value} value={value}>
                      {t(`type.${value}`)}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </label>
              <label className="flex flex-col gap-1.5 text-sm font-medium">
                {t("admitSource")}
                <NativeSelect value={source} onChange={(event) => setSource(event.target.value as AdmitSource)} className="w-full font-normal">
                  {ADMIT_SOURCES.map((value) => (
                    <NativeSelectOption key={value} value={value}>
                      {t(`source.${value}`)}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </label>
              <label className="flex flex-col gap-1.5 text-sm font-medium">
                {t("diet")}
                <NativeSelect value={diet} onChange={(event) => setDiet(event.target.value as Diet)} className="w-full font-normal">
                  {DIETS.map((value) => (
                    <NativeSelectOption key={value || "none"} value={value}>
                      {t(`diets.${value || "none"}`)}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </label>
              <label className="flex flex-col gap-1.5 text-sm font-medium sm:col-span-2">
                {t("reason")}
                <Textarea value={reason} maxLength={300} placeholder={t("reasonPlaceholder")} onChange={(event) => setReason(event.target.value)} className="font-normal" />
              </label>
            </div>
          </Step>
        </div>

        {/* Sticks below the shell's top bar (h-14). */}
        <aside aria-label={t("summary.title")} className="flex min-w-0 flex-col gap-3 rounded-xl border bg-card p-4 @min-[48rem]/admit:sticky @min-[48rem]/admit:top-18">
          <h3 className="font-semibold">{t("summary.title")}</h3>
          {details}
          {blocked || warning ? (
            <p role="alert" className={cn("flex gap-2 rounded-lg border p-2 text-sm", blocked && "border-destructive/50 text-destructive")}>
              <TriangleAlertIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              {blocked || warning}
            </p>
          ) : null}
          <Button type="button" size="lg" disabled={!ready} onClick={() => setConfirming(true)}>
            {t("admit")}
          </Button>
          {!ready && !blocked ? <p className="text-center text-xs text-muted-foreground">{t("hint")}</p> : null}
        </aside>
      </div>

      <Dialog open={confirming && Boolean(ready)} onOpenChange={setConfirming}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("confirm.title")}</DialogTitle>
            <DialogDescription>{t("confirm.description")}</DialogDescription>
          </DialogHeader>
          {details}
          {warning ? <p className="text-sm font-medium">{warning}</p> : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setConfirming(false)}>
              {t("confirm.back")}
            </Button>
            <Button type="button" onClick={confirm}>
              {t("admit")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
