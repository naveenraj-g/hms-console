import { z } from "zod";
import { CODEABLE_CONCEPT, CONTACT_POINT, IDENTIFIER, PERIOD, REFERENCE } from "@/modules/shared/server/fhir/fragments";
import { CodeableConceptNodeSchema, CodingNodeSchema, ContactPointNodeSchema, IdentifierNodeSchema, PeriodNodeSchema, ReferenceNodeSchema } from "@/modules/shared/server/fhir/nodes";

/** What the table needs, and everything one record has. */
export const LIST_FIELDS = `
  id
  meta { lastUpdated }
  status
  name
  address
  connectionType { system code display }
  managingOrganization { ${REFERENCE} }
`;

export const FIELDS = `
  id
  meta { lastUpdated }
  status
  name
  address
  connectionType { system code display }
  payloadType { ${CODEABLE_CONCEPT} }
  payloadMimeType
  header
  managingOrganization { ${REFERENCE} }
  contact { ${CONTACT_POINT} }
  identifier { ${IDENTIFIER} }
  period { ${PERIOD} }
`;

export const EndpointNodeSchema = z.object({
  id: z.string(),
  meta: z.object({ lastUpdated: z.string().nullish() }).nullish(),
  status: z.string().nullish(),
  name: z.string().nullish(),
  address: z.string().nullish(),
  connectionType: CodingNodeSchema.nullish(),
  payloadType: z.array(CodeableConceptNodeSchema).nullish(),
  payloadMimeType: z.array(z.string()).nullish(),
  header: z.array(z.string()).nullish(),
  managingOrganization: ReferenceNodeSchema.nullish(),
  contact: z.array(ContactPointNodeSchema).nullish(),
  identifier: z.array(IdentifierNodeSchema).nullish(),
  period: PeriodNodeSchema.nullish(),
});
export type EndpointNode = z.infer<typeof EndpointNodeSchema>;
