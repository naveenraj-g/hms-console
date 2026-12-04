import { z } from "zod";
import { CODEABLE_CONCEPT, CONTACT_POINT, IDENTIFIER, PERIOD, REFERENCE } from "@/modules/shared/server/fhir/fragments";
import { CodeableConceptNodeSchema, ContactPointNodeSchema, IdentifierNodeSchema, PeriodNodeSchema, ReferenceNodeSchema } from "@/modules/shared/server/fhir/nodes";

export const LIST_FIELDS = `
  id
  meta { lastUpdated }
  active
  practitioner { ${REFERENCE} }
  organization { ${REFERENCE} }
  code { ${CODEABLE_CONCEPT} }
  specialty { ${CODEABLE_CONCEPT} }
`;

export const FIELDS = `
  id
  meta { lastUpdated }
  active
  period { ${PERIOD} }
  practitioner { ${REFERENCE} }
  organization { ${REFERENCE} }
  code { ${CODEABLE_CONCEPT} }
  specialty { ${CODEABLE_CONCEPT} }
  location { ${REFERENCE} }
  healthcareService { ${REFERENCE} }
  telecom { ${CONTACT_POINT} }
  identifier { ${IDENTIFIER} }
  availableTime { daysOfWeek allDay availableStartTime availableEndTime }
  notAvailable { description during { ${PERIOD} } }
  availabilityExceptions
  endpoint { ${REFERENCE} }
`;

const concepts = z.array(CodeableConceptNodeSchema).nullish();
const references = z.array(ReferenceNodeSchema).nullish();

export const PractitionerRoleNodeSchema = z.object({
  id: z.string(),
  meta: z.object({ lastUpdated: z.string().nullish() }).nullish(),
  active: z.boolean().nullish(),
  period: PeriodNodeSchema.nullish(),
  practitioner: ReferenceNodeSchema.nullish(),
  organization: ReferenceNodeSchema.nullish(),
  code: concepts,
  specialty: concepts,
  location: references,
  healthcareService: references,
  telecom: z.array(ContactPointNodeSchema).nullish(),
  identifier: z.array(IdentifierNodeSchema).nullish(),
  availableTime: z
    .array(
      z.object({
        daysOfWeek: z.array(z.string()).nullish(),
        allDay: z.boolean().nullish(),
        availableStartTime: z.string().nullish(),
        availableEndTime: z.string().nullish(),
      }),
    )
    .nullish(),
  notAvailable: z.array(z.object({ description: z.string().nullish(), during: PeriodNodeSchema.nullish() })).nullish(),
  availabilityExceptions: z.string().nullish(),
  endpoint: references,
});
export type PractitionerRoleNode = z.infer<typeof PractitionerRoleNodeSchema>;
