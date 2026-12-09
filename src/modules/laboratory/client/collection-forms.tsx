"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { testName, type LabOrder } from "@/modules/shared/entities/diagnostics/order";
import type { SampleInput, ScanInput } from "../entities/bench";
import { bodyPartOf, modalityOf, type SpecimenType } from "../entities/tests";

const pad = (value: number) => String(value).padStart(2, "0");
/** An ISO instant as the value of a date-time field (the demo takes the browser's clock to be the clinic's). */
export const toLocalInput = (iso: string) => {
  const date = new Date(iso);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};
export const fromLocalInput = (value: string) => new Date(value).toISOString();

/** The id, label number and time of a new sample or scan, made when its form first appears. */
const fresh = (prefix: string) => {
  const now = Date.now();
  return { id: `demo-lab-${now}`, accession: `${prefix}-${String(now).slice(-5)}`, now: new Date(now).toISOString() };
};

function Field({ label, children, wide }: { label: string; children: ReactNode; wide?: boolean }) {
  return (
    <label className={`flex flex-col gap-1.5 text-sm font-medium ${wide ? "sm:col-span-2" : ""}`}>
      {label}
      {children}
    </label>
  );
}

/**
 * Taking the sample, right in the test's card: the number on the label, when, by whom, how much. One sample can serve
 * the patient's other tests of the same kind, which are ticked by default.
 */
export function SampleForm({
  order,
  type,
  sameKind,
  operator,
  onSave,
}: {
  order: LabOrder;
  type: SpecimenType;
  /** The patient's other tests that wait for the same kind of sample. */
  sameKind: LabOrder[];
  operator: string;
  onSave: (input: SampleInput, orderIds: string[]) => void;
}) {
  const t = useTranslations("laboratory.bench");
  const [start] = useState(() => fresh("S"));
  const [accession, setAccession] = useState(start.accession);
  const [collectedAt, setCollectedAt] = useState(toLocalInput(start.now));
  const [collector, setCollector] = useState(operator);
  const [volume, setVolume] = useState("");
  const [note, setNote] = useState("");
  const [left, setLeft] = useState<Record<string, boolean>>({});

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const ids = [order.request.id, ...sameKind.filter((other) => !left[other.request.id]).map((other) => other.request.id)];
    onSave({ id: start.id, accession, type, collectedAt: fromLocalInput(collectedAt), collector, volume, note }, ids);
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-3 rounded-lg border border-primary/40 bg-primary/5 p-3">
      <h3 className="font-medium">{t("sample.title", { type: t(`specimen.${type}`) })}</h3>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={t("sample.number")}>
          <Input required value={accession} maxLength={30} onChange={(event) => setAccession(event.target.value)} />
        </Field>
        <Field label={t("sample.collectedAt")}>
          <Input required type="datetime-local" max={toLocalInput(start.now)} value={collectedAt} onChange={(event) => setCollectedAt(event.target.value)} />
        </Field>
        <Field label={t("sample.collector")}>
          <Input required value={collector} maxLength={80} onChange={(event) => setCollector(event.target.value)} />
        </Field>
        <Field label={t("sample.volume")}>
          <Input type="number" min="0.1" step="0.1" inputMode="decimal" value={volume} onChange={(event) => setVolume(event.target.value)} />
        </Field>
        <Field label={t("sample.note")} wide>
          <Textarea value={note} maxLength={500} rows={2} placeholder={t("sample.noteHint")} onChange={(event) => setNote(event.target.value)} className="font-normal" />
        </Field>
      </div>
      {sameKind.length > 0 ? (
        <fieldset className="flex flex-col gap-1.5 text-sm">
          <legend className="font-medium">{t("sample.alsoFor")}</legend>
          {sameKind.map((other) => (
            <label key={other.request.id} className="flex items-center gap-2">
              <Checkbox checked={!left[other.request.id]} onCheckedChange={(checked) => setLeft({ ...left, [other.request.id]: !checked })} />
              {testName(other)}
            </label>
          ))}
        </fieldset>
      ) : null}
      <Button type="submit" className="self-end">
        {t("sample.save")}
      </Button>
    </form>
  );
}

const MODALITIES = ["US", "CT", "MR", "DX", "OT"] as const;

/** Recording the scan, right in the test's card: the machine, the body part, who did it, when, how many images. */
export function ScanForm({ order, operator, onSave }: { order: LabOrder; operator: string; onSave: (input: ScanInput) => void }) {
  const t = useTranslations("laboratory.bench");
  const [start] = useState(() => fresh("R"));
  const [modality, setModality] = useState<string>(modalityOf(testName(order)));
  const [bodyPart, setBodyPart] = useState(bodyPartOf(testName(order)));
  const [accession, setAccession] = useState(start.accession);
  const [startedAt, setStartedAt] = useState(toLocalInput(start.now));
  const [technologist, setTechnologist] = useState(operator);
  const [series, setSeries] = useState("1");
  const [images, setImages] = useState("");
  const [contrast, setContrast] = useState(false);
  const [note, setNote] = useState("");

  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSave({ id: start.id, accession, modality, bodyPart, contrast, startedAt: fromLocalInput(startedAt), technologist, series, images, note });
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-3 rounded-lg border border-primary/40 bg-primary/5 p-3">
      <h3 className="font-medium">{t("scan.title")}</h3>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={t("scan.modality")}>
          <NativeSelect value={modality} onChange={(event) => setModality(event.target.value)}>
            {MODALITIES.map((code) => (
              <NativeSelectOption key={code} value={code}>
                {t(`scan.modalities.${code}`)}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
        <Field label={t("scan.bodyPart")}>
          <Input required value={bodyPart} maxLength={60} onChange={(event) => setBodyPart(event.target.value)} />
        </Field>
        <Field label={t("scan.startedAt")}>
          <Input required type="datetime-local" max={toLocalInput(start.now)} value={startedAt} onChange={(event) => setStartedAt(event.target.value)} />
        </Field>
        <Field label={t("scan.technologist")}>
          <Input required value={technologist} maxLength={80} onChange={(event) => setTechnologist(event.target.value)} />
        </Field>
        <Field label={t("scan.number")}>
          <Input required value={accession} maxLength={30} onChange={(event) => setAccession(event.target.value)} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t("scan.series")}>
            <Input type="number" min="1" step="1" inputMode="numeric" value={series} onChange={(event) => setSeries(event.target.value)} />
          </Field>
          <Field label={t("scan.images")}>
            <Input type="number" min="1" step="1" inputMode="numeric" value={images} onChange={(event) => setImages(event.target.value)} />
          </Field>
        </div>
        <label className="flex items-center gap-2 text-sm font-medium sm:col-span-2">
          <Checkbox checked={contrast} onCheckedChange={(checked) => setContrast(Boolean(checked))} />
          {t("scan.contrast")}
        </label>
        <Field label={t("scan.note")} wide>
          <Textarea value={note} maxLength={500} rows={2} placeholder={t("scan.noteHint")} onChange={(event) => setNote(event.target.value)} className="font-normal" />
        </Field>
      </div>
      <Button type="submit" className="self-end">
        {t("scan.save")}
      </Button>
    </form>
  );
}
