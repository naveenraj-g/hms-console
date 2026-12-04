import { z } from "zod";
import { CODEABLE_CONCEPT, IDENTIFIER, REFERENCE } from "@/modules/shared/server/fhir/fragments";
import { CodeableConceptNodeSchema, IdentifierNodeSchema, ReferenceNodeSchema } from "@/modules/shared/server/fhir/nodes";

export const LIST_FIELDS = `
  id
  meta { lastUpdated }
  status
  start
  end
  schedule { ${REFERENCE} }
  appointmentType { ${CODEABLE_CONCEPT} }
`;

export const FIELDS = `
  id
  meta { lastUpdated }
  identifier { ${IDENTIFIER} }
  serviceCategory { ${CODEABLE_CONCEPT} }
  serviceType { ${CODEABLE_CONCEPT} }
  specialty { ${CODEABLE_CONCEPT} }
  appointmentType { ${CODEABLE_CONCEPT} }
  schedule { ${REFERENCE} }
  status
  start
  end
  overbooked
  comment
`;

const concepts = z.array(CodeableConceptNodeSchema).nullish();

export const SlotNodeSchema = z.object({
  id: z.string(),
  meta: z.object({ lastUpdated: z.string().nullish() }).nullish(),
  identifier: z.array(IdentifierNodeSchema).nullish(),
  serviceCategory: concepts,
  serviceType: concepts,
  specialty: concepts,
  appointmentType: CodeableConceptNodeSchema.nullish(),
  schedule: ReferenceNodeSchema.nullish(),
  status: z.string().nullish(),
  start: z.string().nullish(),
  end: z.string().nullish(),
  overbooked: z.boolean().nullish(),
  comment: z.string().nullish(),
});
export type SlotNode = z.infer<typeof SlotNodeSchema>;
