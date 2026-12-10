import { z } from "zod";
import { CODEABLE_CONCEPT, REFERENCE } from "@/modules/shared/server/fhir/fragments";
import { CodeableConceptNodeSchema, ReferenceNodeSchema } from "@/modules/shared/server/fhir/nodes";
import type { SearchParam } from "@/modules/shared/server/fhir/resource-service";
import type { GraphQLOperation } from "@/modules/shared/server/graphql";

const concepts = z.array(CodeableConceptNodeSchema).nullish();
const references = z.array(ReferenceNodeSchema).nullish();

export const RoleNodeSchema = z.object({
  id: z.string(),
  active: z.boolean().nullish(),
  practitioner: ReferenceNodeSchema.nullish(),
  specialty: concepts,
  location: references,
  healthcareService: references,
});
export type RoleNode = z.infer<typeof RoleNodeSchema>;

const SearchDataSchema = z.object({
  searchFhirPractitionerRoles: z.object({
    practitionerRoles: z.array(RoleNodeSchema),
    /** The practitioners, healthcare services and locations the roles point to, as raw FHIR JSON. */
    included: z.array(z.record(z.string(), z.unknown())).nullish(),
  }),
});

/** Roles with the practitioner, service and place they point to, read in ONE request through `_include`. */
export const searchDoctors = (variables: { params: SearchParam[]; count: number }): GraphQLOperation<z.infer<typeof SearchDataSchema>> => ({
  name: "SearchDoctors",
  query: `query SearchDoctors($params: [FhirSearchParamInput!], $count: Int!, $include: [String!]) {
    searchFhirPractitionerRoles(params: $params, count: $count, include: $include) {
      practitionerRoles {
        id active
        practitioner { ${REFERENCE} }
        specialty { ${CODEABLE_CONCEPT} }
        location { ${REFERENCE} }
        healthcareService { ${REFERENCE} }
      }
      included
    }
  }`,
  variables: { ...variables, include: ["PractitionerRole:practitioner", "PractitionerRole:service", "PractitionerRole:location"] },
  schema: SearchDataSchema,
});
