import { z } from "zod";
import { CODEABLE_CONCEPT, IDENTIFIER, PERIOD, REFERENCE } from "@/modules/shared/server/fhir/fragments";
import { CodeableConceptNodeSchema, IdentifierNodeSchema, PeriodNodeSchema, ReferenceNodeSchema } from "@/modules/shared/server/fhir/nodes";

export const LIST_FIELDS = `
  id
  meta { lastUpdated }
  active
  actor { ${REFERENCE} }
  serviceType { ${CODEABLE_CONCEPT} }
  specialty { ${CODEABLE_CONCEPT} }
  planningHorizon { ${PERIOD} }
`;

export const FIELDS = `
  id
  meta { lastUpdated }
  active
  identifier { ${IDENTIFIER} }
  serviceCategory { ${CODEABLE_CONCEPT} }
  serviceType { ${CODEABLE_CONCEPT} }
  specialty { ${CODEABLE_CONCEPT} }
  actor { ${REFERENCE} }
  planningHorizon { ${PERIOD} }
  comment
`;

const concepts = z.array(CodeableConceptNodeSchema).nullish();

export const ScheduleNodeSchema = z.object({
  id: z.string(),
  meta: z.object({ lastUpdated: z.string().nullish() }).nullish(),
  active: z.boolean().nullish(),
  identifier: z.array(IdentifierNodeSchema).nullish(),
  serviceCategory: concepts,
  serviceType: concepts,
  specialty: concepts,
  actor: z.array(ReferenceNodeSchema).nullish(),
  planningHorizon: PeriodNodeSchema.nullish(),
  comment: z.string().nullish(),
});
export type ScheduleNode = z.infer<typeof ScheduleNodeSchema>;
