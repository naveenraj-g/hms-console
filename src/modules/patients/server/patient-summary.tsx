import "server-only";

import { PatientIdentity } from "../client/patients/patient-identity";
import { ageInYears, patientDisplayName } from "../entities/patient";
import { FormServerError } from "@/modules/shared/client/forms";
import { loadForPage } from "@/modules/shared/server/errors";
import { getPatientController } from "./interface-adapters/patients";

/** Who the patient is, read from the FHIR gateway. Check the page's permission before rendering it. */
export async function PatientSummary({ id, compact }: { id: string; compact?: boolean }) {
  const result = await loadForPage(() => getPatientController(id));
  if (result.error) return <FormServerError error={result.error} />;

  const patient = result.data;
  return (
    <PatientIdentity
      compact={compact}
      name={patientDisplayName(patient)}
      identifier={patient.identifiers.find((item) => item.value)?.value ?? ""}
      gender={patient.gender}
      birthDate={patient.birthDate}
      age={String(ageInYears(patient.birthDate, new Date()) ?? "")}
      phone={patient.telecoms.find((point) => point.system === "phone")?.value ?? ""}
      active={patient.active}
      deceased={patient.deceased}
    />
  );
}
