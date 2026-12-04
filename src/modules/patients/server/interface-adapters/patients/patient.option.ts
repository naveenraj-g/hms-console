import type { Patient } from "../../../entities/patient";
import { patientLabel } from "./patient.presenter";

/** A Patient as offered in a picker. */
export interface PatientOption {
  /** FHIR reference, "Patient/123". */
  reference: string;
  name: string;
}

export const toPatientOption = (patient: Patient): PatientOption => ({ reference: `Patient/${patient.id}`, name: patientLabel(patient) });
