import { z } from "zod";
import { CODEABLE_CONCEPT, IDENTIFIER, PERIOD, REFERENCE } from "@/modules/shared/server/fhir/fragments";
import { CodeableConceptNodeSchema, IdentifierNodeSchema, PeriodNodeSchema, ReferenceNodeSchema } from "@/modules/shared/server/fhir/nodes";

export const LIST_FIELDS = `
  id
  meta { lastUpdated }
  status
  type { ${CODEABLE_CONCEPT} }
  subscriberId
  beneficiary { ${REFERENCE} }
  payor { ${REFERENCE} }
  period { ${PERIOD} }
`;

export const FIELDS = `
  id
  meta { lastUpdated }
  status
  type { ${CODEABLE_CONCEPT} }
  policyHolder { ${REFERENCE} }
  subscriber { ${REFERENCE} }
  subscriberId
  beneficiary { ${REFERENCE} }
  dependent
  relationship { ${CODEABLE_CONCEPT} }
  period { ${PERIOD} }
  payor { ${REFERENCE} }
  class { type { ${CODEABLE_CONCEPT} } value name }
  order
  network
  costToBeneficiary {
    type { ${CODEABLE_CONCEPT} }
    valueQuantity { value unit }
    valueMoney { value currency }
    exception { type { ${CODEABLE_CONCEPT} } period { ${PERIOD} } }
  }
  subrogation
  contract { ${REFERENCE} }
  identifier { ${IDENTIFIER} }
`;

/** GraphQL Decimal values may come back as numbers or as text. */
const decimal = z.union([z.number(), z.string()]).nullish();

export const CoverageNodeSchema = z.object({
  id: z.string(),
  meta: z.object({ lastUpdated: z.string().nullish() }).nullish(),
  status: z.string().nullish(),
  type: CodeableConceptNodeSchema.nullish(),
  policyHolder: ReferenceNodeSchema.nullish(),
  subscriber: ReferenceNodeSchema.nullish(),
  subscriberId: z.string().nullish(),
  beneficiary: ReferenceNodeSchema.nullish(),
  dependent: z.string().nullish(),
  relationship: CodeableConceptNodeSchema.nullish(),
  period: PeriodNodeSchema.nullish(),
  payor: z.array(ReferenceNodeSchema).nullish(),
  class: z.array(z.object({ type: CodeableConceptNodeSchema.nullish(), value: z.string().nullish(), name: z.string().nullish() })).nullish(),
  order: z.number().nullish(),
  network: z.string().nullish(),
  costToBeneficiary: z
    .array(
      z.object({
        type: CodeableConceptNodeSchema.nullish(),
        valueQuantity: z.object({ value: decimal, unit: z.string().nullish() }).nullish(),
        valueMoney: z.object({ value: decimal, currency: z.string().nullish() }).nullish(),
        exception: z.array(z.object({ type: CodeableConceptNodeSchema.nullish(), period: PeriodNodeSchema.nullish() })).nullish(),
      }),
    )
    .nullish(),
  subrogation: z.boolean().nullish(),
  contract: z.array(ReferenceNodeSchema).nullish(),
  identifier: z.array(IdentifierNodeSchema).nullish(),
});
export type CoverageNode = z.infer<typeof CoverageNodeSchema>;
