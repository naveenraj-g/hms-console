import { z } from "zod";
import { CLINIC_TIME_ZONE } from "@/modules/shared/entities/clinic-time";
import { emptyAddress, emptyContactPoint, emptyHumanName, emptyCodeableConcept } from "@/modules/shared/entities/fhir";
import { GENDERS, emptyPatientForm, emptyPatientContact, type TPatientForm } from "./patient";

/** Country calling codes offered next to the contact number, India first (the default). */
export const PHONE_CODES = ["+91", "+1", "+44", "+971", "+65", "+966", "+974", "+60", "+61"] as const;

/**
 * The short form the front desk fills in to register a patient: name, father's name, gender, date of birth, one contact
 * number, one address. It is turned into the full patient (`registrationToPatient`) so the server and the FHIR mapping
 * stay the same as for the detailed form.
 */
export const PatientRegistrationSchema = z.object({
  name: z.string().trim().min(1, "validation.required").max(200),
  fatherName: z.string().trim().max(200),
  gender: z.enum(["", ...GENDERS]).refine((value): boolean => value !== "", "validation.required"),
  /** Age in years. Only the year of birth is kept (a FHIR date may be just a year), so no date is invented. */
  age: z
    .string()
    .trim()
    .min(1, "validation.required")
    .regex(/^\d{1,3}$/, "validation.invalidFormat")
    .refine((value): boolean => Number(value) <= 120, "validation.invalidFormat"),
  phoneCode: z.enum(PHONE_CODES),
  /** Digits only, without the country code. */
  phone: z
    .string()
    .trim()
    .regex(/^(\d{6,14})?$/, "validation.invalidFormat"),
  addressLine: z.string().trim().max(300),
  city: z.string().trim().max(100),
  state: z.string().trim().max(100),
  postalCode: z
    .string()
    .trim()
    .regex(/^(\d{4,10})?$/, "validation.invalidFormat"),
});
export type TPatientRegistration = z.infer<typeof PatientRegistrationSchema>;

export const emptyRegistration = (): TPatientRegistration => ({
  name: "",
  fatherName: "",
  gender: "",
  age: "",
  phoneCode: "+91",
  phone: "",
  addressLine: "",
  city: "",
  state: "",
  postalCode: "",
});

/** The calendar year at the clinic. */
const clinicYear = (now: Date) => Number(new Intl.DateTimeFormat("en-CA", { timeZone: CLINIC_TIME_ZONE, year: "numeric" }).format(now));

/**
 * The patient this registration stands for. The name is kept as one text (a FHIR HumanName may hold only `text`), the
 * date of birth is the year worked out from the age (a FHIR `birthDate` may be a year alone), the
 * father is a contact person with the relationship "Father" (as text for now: a coded relationship waits for the FHIR
 * server's terminology), the number is a mobile phone, and the address a home address.
 */
export function registrationToPatient(input: TPatientRegistration, now = new Date()): TPatientForm {
  const patient = emptyPatientForm();
  const hasAddress = [input.addressLine, input.city, input.state, input.postalCode].some(Boolean);

  return {
    ...patient,
    names: [{ ...emptyHumanName(), use: "official", text: input.name }],
    gender: input.gender as TPatientForm["gender"],
    birthDate: String(clinicYear(now) - Number(input.age)),
    telecoms: input.phone ? [{ ...emptyContactPoint(), system: "phone", use: "mobile", value: `${input.phoneCode}${input.phone}` }] : [],
    addresses: hasAddress
      ? [{ ...emptyAddress(), use: "home", type: "physical", line: input.addressLine, city: input.city, state: input.state, postalCode: input.postalCode, country: "India" }]
      : [],
    contacts: input.fatherName
      ? [{ ...emptyPatientContact(), relationships: [{ ...emptyCodeableConcept(), text: "Father" }], name: { ...emptyHumanName(), text: input.fatherName } }]
      : [],
  };
}
