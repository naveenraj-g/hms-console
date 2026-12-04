import { z } from "zod";
import { CODEABLE_CONCEPT, IDENTIFIER, PERIOD, REFERENCE } from "@/modules/shared/server/fhir/fragments";
import { CodeableConceptNodeSchema, CodingNodeSchema, IdentifierNodeSchema, PeriodNodeSchema, ReferenceNodeSchema } from "@/modules/shared/server/fhir/nodes";

const ATTACHMENT = "contentType language url size hash title creation";

export const LIST_FIELDS = `
  id
  meta { lastUpdated }
  status
  date
  description
  type { ${CODEABLE_CONCEPT} }
  subject { ${REFERENCE} }
  author { ${REFERENCE} }
  content { attachment { ${ATTACHMENT} } }
`;

export const FIELDS = `
  id
  meta { lastUpdated }
  masterIdentifier { ${IDENTIFIER} }
  identifier { ${IDENTIFIER} }
  status
  type { ${CODEABLE_CONCEPT} }
  category { ${CODEABLE_CONCEPT} }
  subject { ${REFERENCE} }
  date
  author { ${REFERENCE} }
  authenticator { ${REFERENCE} }
  custodian { ${REFERENCE} }
  relatesTo { code target { ${REFERENCE} } }
  description
  securityLabel { ${CODEABLE_CONCEPT} }
  content { attachment { ${ATTACHMENT} } format { system code display } }
  context {
    encounter { ${REFERENCE} }
    event { ${CODEABLE_CONCEPT} }
    period { ${PERIOD} }
    facilityType { ${CODEABLE_CONCEPT} }
    practiceSetting { ${CODEABLE_CONCEPT} }
    sourcePatientInfo { ${REFERENCE} }
    related { ${REFERENCE} }
  }
`;

const AttachmentNodeSchema = z.object({
  contentType: z.string().nullish(),
  language: z.string().nullish(),
  url: z.string().nullish(),
  size: z.number().nullish(),
  hash: z.string().nullish(),
  title: z.string().nullish(),
  creation: z.string().nullish(),
});

const concepts = z.array(CodeableConceptNodeSchema).nullish();
const references = z.array(ReferenceNodeSchema).nullish();

export const DocumentReferenceNodeSchema = z.object({
  id: z.string(),
  meta: z.object({ lastUpdated: z.string().nullish() }).nullish(),
  masterIdentifier: IdentifierNodeSchema.nullish(),
  identifier: z.array(IdentifierNodeSchema).nullish(),
  status: z.string().nullish(),
  type: CodeableConceptNodeSchema.nullish(),
  category: concepts,
  subject: ReferenceNodeSchema.nullish(),
  date: z.string().nullish(),
  author: references,
  authenticator: ReferenceNodeSchema.nullish(),
  custodian: ReferenceNodeSchema.nullish(),
  relatesTo: z.array(z.object({ code: z.string().nullish(), target: ReferenceNodeSchema.nullish() })).nullish(),
  description: z.string().nullish(),
  securityLabel: concepts,
  content: z.array(z.object({ attachment: AttachmentNodeSchema.nullish(), format: CodingNodeSchema.nullish() })).nullish(),
  context: z
    .object({
      encounter: references,
      event: concepts,
      period: PeriodNodeSchema.nullish(),
      facilityType: CodeableConceptNodeSchema.nullish(),
      practiceSetting: CodeableConceptNodeSchema.nullish(),
      sourcePatientInfo: ReferenceNodeSchema.nullish(),
      related: references,
    })
    .nullish(),
});
export type DocumentReferenceNode = z.infer<typeof DocumentReferenceNodeSchema>;
