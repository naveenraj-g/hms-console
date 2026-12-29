import { z } from "zod";
import {
  CodeableConceptSchema,
  ContactPointSchema,
  IdentifierSchema,
  ReferenceSchema,
  emptyCodeableConcept,
  emptyReference,
} from "@/modules/shared/entities/fhir";
import type { TableQueryConfig } from "@/modules/shared/entities/table/search-params";

export const DEVICE_NAME_TYPES = [
  "udi-label-name",
  "user-friendly-name",
  "patient-reported-name",
  "manufacturer-name",
  "model-name",
  "other",
] as const;
export type DeviceNameType = (typeof DEVICE_NAME_TYPES)[number];
export const isDeviceNameType = (value: string): value is DeviceNameType =>
  (DEVICE_NAME_TYPES as readonly string[]).includes(value);

const hasConcept = (c: z.infer<typeof CodeableConceptSchema>): boolean =>
  Boolean(c.text.trim() || c.coding.some((item) => Boolean(item.code.trim() || item.display.trim())));

export const DeviceNameSchema = z
  .object({
    name: z.string().trim().max(200),
    type: z.enum(["", ...DEVICE_NAME_TYPES]),
  })
  .refine((d) => !d.name || Boolean(d.type), {
    message: "Device name type is required",
    path: ["type"],
  });
export type DeviceNameForm = z.infer<typeof DeviceNameSchema>;

export const DeviceSpecializationSchema = z
  .object({
    systemType: z.string().trim().max(200),
    version: z.string().trim().max(50),
  })
  .refine((s) => !s.version || Boolean(s.systemType), {
    message: "System type is required when version is specified",
    path: ["systemType"],
  });
export type DeviceSpecializationForm = z.infer<typeof DeviceSpecializationSchema>;

export const DeviceCapabilitySchema = z
  .object({
    type: CodeableConceptSchema,
    description: z.array(CodeableConceptSchema).max(10),
  })
  .refine((c) => !c.description.some(hasConcept) || hasConcept(c.type), {
    message: "Capability type is required when description is set",
    path: ["type"],
  });
export type DeviceCapabilityForm = z.infer<typeof DeviceCapabilitySchema>;

export const DeviceUdiSchema = z
  .object({
    deviceIdentifier: z.string().trim().max(200),
    issuer: z.string().trim().max(300),
    jurisdiction: z.string().trim().max(300),
  })
  .refine(
    (u) =>
      !(u.deviceIdentifier || u.issuer || u.jurisdiction) ||
      (Boolean(u.deviceIdentifier) && Boolean(u.issuer) && Boolean(u.jurisdiction)),
    {
      message: "Device identifier, issuer, and jurisdiction are all required",
      path: ["deviceIdentifier"],
    },
  );
export type DeviceUdiForm = z.infer<typeof DeviceUdiSchema>;

/**
 * The create and edit form, shared by the browser form and the server action. Covers FHIR R4 `DeviceDefinition`.
 */
export const DeviceDefinitionFormSchema = z
  .object({
    deviceName: z.array(DeviceNameSchema).max(20),
    type: CodeableConceptSchema,
    manufacturerString: z.string().trim().max(200),
    manufacturerReference: ReferenceSchema,
    modelNumber: z.string().trim().max(120),
    version: z.array(z.string().trim().max(50)).max(20),
    owner: ReferenceSchema,
    parentDevice: ReferenceSchema,
    specialization: z.array(DeviceSpecializationSchema).max(20),
    capability: z.array(DeviceCapabilitySchema).max(20),
    safety: z.array(CodeableConceptSchema).max(20),
    udiDeviceIdentifier: z.array(DeviceUdiSchema).max(20),
    contact: z.array(ContactPointSchema).max(20),
    onlineInformation: z.string().trim().max(300),
    url: z.string().trim().max(300),
    note: z.string().trim().max(2000),
    identifier: z.array(IdentifierSchema).max(20),
  })
  .refine(
    (d) =>
      d.deviceName.some((n) => Boolean(n.name.trim())) ||
      Boolean(d.modelNumber.trim()) ||
      hasConcept(d.type),
    {
      message: "Provide at least a device name, model number, or device type",
      path: ["deviceName"],
    },
  )
  .refine(
    (d) =>
      !(
        Boolean(d.manufacturerString.trim()) &&
        Boolean(d.manufacturerReference.reference.trim() || d.manufacturerReference.display.trim())
      ),
    {
      message: "Specify either manufacturer name or manufacturer reference, not both",
      path: ["manufacturerString"],
    },
  );
export type TDeviceDefinitionForm = z.infer<typeof DeviceDefinitionFormSchema>;

export const DeviceDefinitionUpdateSchema = DeviceDefinitionFormSchema.extend({
  id: z.string().regex(/^[A-Za-z0-9\-.]{1,64}$/),
});
export type TDeviceDefinitionUpdate = z.infer<typeof DeviceDefinitionUpdateSchema>;

/** A FHIR R4 DeviceDefinition as the application sees it. */
export type DeviceDefinition = TDeviceDefinitionForm & {
  id: string;
  /** ISO timestamp of the last change on the FHIR server. */
  lastUpdated?: string;
};

/** One row of the Device definitions table: plain strings and counts the UI renders directly. */
export interface DeviceDefinitionRow {
  id: string;
  name: string;
  type: string;
  manufacturer: string;
  modelNumber: string;
  capabilityCount: number;
  lastUpdated: string;
}

/** The URL query of the device definitions table. */
export const deviceDefinitionsQueryConfig = {
  pageSizes: [10, 20, 50],
  sortableColumns: ["lastUpdated"],
  filterableColumns: [],
  defaultSort: [{ id: "lastUpdated", desc: true }],
  maxSearchLength: 80,
} as const satisfies TableQueryConfig;

export const emptyDeviceName = (): DeviceNameForm => ({
  name: "",
  type: "user-friendly-name",
});

export const emptyDeviceSpecialization = (): DeviceSpecializationForm => ({
  systemType: "",
  version: "",
});

export const emptyDeviceCapability = (): DeviceCapabilityForm => ({
  type: emptyCodeableConcept(),
  description: [],
});

export const emptyDeviceUdi = (): DeviceUdiForm => ({
  deviceIdentifier: "",
  issuer: "",
  jurisdiction: "",
});

/** A new DeviceDefinition: one blank deviceName row, fresh arrays. */
export const emptyDeviceDefinitionForm = (): TDeviceDefinitionForm => ({
  deviceName: [emptyDeviceName()],
  type: emptyCodeableConcept(),
  manufacturerString: "",
  manufacturerReference: emptyReference(),
  modelNumber: "",
  version: [],
  owner: emptyReference(),
  parentDevice: emptyReference(),
  specialization: [],
  capability: [],
  safety: [],
  udiDeviceIdentifier: [],
  contact: [],
  onlineInformation: "",
  url: "",
  note: "",
  identifier: [],
});
