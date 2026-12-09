"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { SearchIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";

export interface PickedPatient {
  id: string;
  name: string;
}

interface Option {
  reference: string;
  name: string;
}

/** The parts of the patient record shown to make sure it is the right person. */
export interface PatientFacts {
  identifier: string;
  gender: string;
  birthDate: string;
  phone: string;
  deceased: boolean;
}

async function getJson<T>(url: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(String(response.status));
  return (await response.json()) as T;
}

interface PatientResponse {
  entity: {
    identifiers: { value: string }[];
    gender: string;
    birthDate: string;
    telecoms: { system: string; value: string }[];
    deceased: boolean;
  };
}

/** Live data: the chosen patient's record, from the same endpoint as the patient quick view. */
export function usePatientFacts(id: string | undefined) {
  return useQuery({
    queryKey: ["admissions", "patient", id],
    enabled: Boolean(id),
    queryFn: async ({ signal }): Promise<PatientFacts> => {
      const { entity } = await getJson<PatientResponse>(`/api/patients/patients/${id}`, signal);
      return {
        identifier: entity.identifiers.find((item) => item.value)?.value ?? "",
        gender: entity.gender,
        birthDate: entity.birthDate,
        phone: entity.telecoms.find((point) => point.system === "phone")?.value ?? "",
        deceased: entity.deceased,
      };
    },
  });
}

/** Find a registered patient by name (live data), then show who was chosen. */
export function PatientPicker({ patient, onChange }: { patient: PickedPatient | null; onChange: (patient: PickedPatient | null) => void }) {
  const t = useTranslations("admissions.admit");
  const tp = useTranslations("patients.patients");
  const [typed, setTyped] = useState("");
  const [q, setQ] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setQ(typed.trim()), 250);
    return () => clearTimeout(timer);
  }, [typed]);

  const results = useQuery({
    queryKey: ["admissions", "patient-search", q],
    enabled: !patient,
    queryFn: async ({ signal }) => (await getJson<{ items: Option[] }>(`/api/patients/patients/search?q=${encodeURIComponent(q)}`, signal)).items,
  });
  const facts = usePatientFacts(patient?.id);

  if (patient) {
    const data = facts.data;
    const gender = data && ["male", "female", "other", "unknown"].includes(data.gender) ? tp(`gender.${data.gender as "male"}`) : "";
    return (
      <div className="flex flex-wrap items-center gap-3 rounded-lg border bg-background p-3">
        <Avatar className="size-10">
          <AvatarFallback className="bg-primary/10 font-semibold text-primary">{patient.name.slice(0, 2).toUpperCase()}</AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{patient.name}</p>
          <p className="text-sm text-muted-foreground">
            {facts.isPending ? t("loading") : facts.isError ? t("patientError") : [data?.identifier, gender, data?.birthDate, data?.phone].filter(Boolean).join(" · ")}
          </p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={() => onChange(null)}>
          {t("changePatient")}
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="relative">
        <SearchIcon className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <Input value={typed} onChange={(event) => setTyped(event.target.value)} placeholder={t("searchPatient")} aria-label={t("searchPatient")} className="ps-8" />
      </div>
      {results.isPending ? (
        <p className="flex items-center gap-2 p-2 text-sm text-muted-foreground">
          <Spinner /> {t("loading")}
        </p>
      ) : results.isError ? (
        <p role="alert" className="p-2 text-sm text-destructive">
          {t("searchError")}
        </p>
      ) : results.data.length === 0 ? (
        <p className="p-2 text-sm text-muted-foreground">{t("noPatient")}</p>
      ) : (
        <ul className="grid max-h-56 gap-1 overflow-y-auto sm:grid-cols-2">
          {results.data.map((option) => (
            <li key={option.reference}>
              <button
                type="button"
                onClick={() => onChange({ id: option.reference.split("/")[1], name: option.name })}
                className="w-full truncate rounded-lg border bg-background px-3 py-2 text-left text-sm outline-none transition-colors hover:border-primary focus-visible:ring-3 focus-visible:ring-ring/50"
              >
                {option.name}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
