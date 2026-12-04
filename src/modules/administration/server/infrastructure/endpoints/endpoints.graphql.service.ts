import { z } from "zod";
import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { GraphQLClient, GraphQLOperation } from "@/modules/shared/server/graphql";
import type { EndpointOption, EndpointsService } from "../../domain/endpoints.service";

const DataSchema = z.object({
  searchFhirEndpoints: z.object({
    endpoints: z.array(z.object({ id: z.string(), name: z.string().nullish(), address: z.string().nullish() })),
  }),
});

const searchEndpoints = (variables: { params?: { name: string; value: string }[]; count: number }): GraphQLOperation<z.infer<typeof DataSchema>> => ({
  name: "SearchEndpoints",
  query: `query SearchEndpoints($params: [FhirSearchParamInput!], $count: Int!) {
    searchFhirEndpoints(params: $params, count: $count, offset: 0, sort: "name") {
      endpoints { id name address }
    }
  }`,
  variables,
  schema: DataSchema,
});

/** Endpoints from the FHIR gateway: a name search for the picker. An endpoint without a name shows its address. */
export class EndpointsGraphqlService implements EndpointsService {
  constructor(private readonly gateway: GraphQLClient) {}

  async search(actor: Actor, text: string, limit: number): Promise<EndpointOption[]> {
    const data = await this.gateway.execute(
      searchEndpoints({ params: text ? [{ name: "name:contains", value: text }] : undefined, count: limit }),
      actor,
    );
    return data.searchFhirEndpoints.endpoints.map((endpoint) => ({
      reference: `Endpoint/${endpoint.id}`,
      name: endpoint.name || endpoint.address || endpoint.id,
    }));
  }
}
