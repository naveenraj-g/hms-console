import { z } from "zod";
import { ADDRESS, CODEABLE_CONCEPT, CONTACT_POINT, HUMAN_NAME, IDENTIFIER, PERIOD, REFERENCE } from "@/modules/shared/server/fhir/fragments";
import {
  AddressNodeSchema,
  CodeableConceptNodeSchema,
  ContactPointNodeSchema,
  HumanNameNodeSchema,
  IdentifierNodeSchema,
  PeriodNodeSchema,
  ReferenceNodeSchema,
} from "@/modules/shared/server/fhir/nodes";

export const LIST_FIELDS = `
  id
  meta { lastUpdated }
  active
  gender
  birthDate
  deceasedBoolean
  deceasedDateTime
  name { ${HUMAN_NAME} }
  telecom { ${CONTACT_POINT} }
  identifier { ${IDENTIFIER} }
`;

export const FIELDS = `
  id
  meta { lastUpdated }
  active
  gender
  birthDate
  deceasedBoolean
  deceasedDateTime
  multipleBirthBoolean
  multipleBirthInteger
  name { ${HUMAN_NAME} }
  telecom { ${CONTACT_POINT} }
  address { ${ADDRESS} }
  identifier { ${IDENTIFIER} }
  maritalStatus { ${CODEABLE_CONCEPT} }
  contact {
    relationship { ${CODEABLE_CONCEPT} }
    name { ${HUMAN_NAME} }
    telecom { ${CONTACT_POINT} }
    address { ${ADDRESS} }
    gender
    organization { ${REFERENCE} }
    period { ${PERIOD} }
  }
  communication { language { ${CODEABLE_CONCEPT} } preferred }
  generalPractitioner { ${REFERENCE} }
  managingOrganization { ${REFERENCE} }
  link { other { ${REFERENCE} } type }
`;

export const PatientNodeSchema = z.object({
  id: z.string(),
  meta: z.object({ lastUpdated: z.string().nullish() }).nullish(),
  active: z.boolean().nullish(),
  gender: z.string().nullish(),
  birthDate: z.string().nullish(),
  deceasedBoolean: z.boolean().nullish(),
  deceasedDateTime: z.string().nullish(),
  multipleBirthBoolean: z.boolean().nullish(),
  multipleBirthInteger: z.number().nullish(),
  name: z.array(HumanNameNodeSchema).nullish(),
  telecom: z.array(ContactPointNodeSchema).nullish(),
  address: z.array(AddressNodeSchema).nullish(),
  identifier: z.array(IdentifierNodeSchema).nullish(),
  maritalStatus: CodeableConceptNodeSchema.nullish(),
  contact: z
    .array(
      z.object({
        relationship: z.array(CodeableConceptNodeSchema).nullish(),
        name: HumanNameNodeSchema.nullish(),
        telecom: z.array(ContactPointNodeSchema).nullish(),
        address: AddressNodeSchema.nullish(),
        gender: z.string().nullish(),
        organization: ReferenceNodeSchema.nullish(),
        period: PeriodNodeSchema.nullish(),
      }),
    )
    .nullish(),
  communication: z.array(z.object({ language: CodeableConceptNodeSchema.nullish(), preferred: z.boolean().nullish() })).nullish(),
  generalPractitioner: z.array(ReferenceNodeSchema).nullish(),
  managingOrganization: ReferenceNodeSchema.nullish(),
  link: z.array(z.object({ other: ReferenceNodeSchema.nullish(), type: z.string().nullish() })).nullish(),
});
export type PatientNode = z.infer<typeof PatientNodeSchema>;
