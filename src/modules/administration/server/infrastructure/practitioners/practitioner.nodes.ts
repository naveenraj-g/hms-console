import { z } from "zod";
import { META, ADDRESS, CODEABLE_CONCEPT, CONTACT_POINT, HUMAN_NAME, IDENTIFIER, PERIOD, REFERENCE } from "@/modules/shared/server/fhir/fragments";
import {
  MetaNodeSchema,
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
  name { ${HUMAN_NAME} }
  telecom { ${CONTACT_POINT} }
`;

export const FIELDS = `
  id
  meta { ${META} }
  active
  gender
  birthDate
  name { ${HUMAN_NAME} }
  telecom { ${CONTACT_POINT} }
  address { ${ADDRESS} }
  identifier { ${IDENTIFIER} }
  qualification { identifier { ${IDENTIFIER} } code { ${CODEABLE_CONCEPT} } period { ${PERIOD} } issuer { ${REFERENCE} } }
  communication { ${CODEABLE_CONCEPT} }
`;

export const PractitionerNodeSchema = z.object({
  id: z.string(),
  meta: MetaNodeSchema.nullish(),
  active: z.boolean().nullish(),
  gender: z.string().nullish(),
  birthDate: z.string().nullish(),
  name: z.array(HumanNameNodeSchema).nullish(),
  telecom: z.array(ContactPointNodeSchema).nullish(),
  address: z.array(AddressNodeSchema).nullish(),
  identifier: z.array(IdentifierNodeSchema).nullish(),
  qualification: z
    .array(
      z.object({
        identifier: z.array(IdentifierNodeSchema).nullish(),
        code: CodeableConceptNodeSchema.nullish(),
        period: PeriodNodeSchema.nullish(),
        issuer: ReferenceNodeSchema.nullish(),
      }),
    )
    .nullish(),
  communication: z.array(CodeableConceptNodeSchema).nullish(),
});
export type PractitionerNode = z.infer<typeof PractitionerNodeSchema>;
