import type { Actor } from "@/modules/shared/entities/auth/actor";
import { ValidationError } from "@/modules/shared/server/errors";
import type { GraphQLClient } from "@/modules/shared/server/graphql";
import type { ReferralsService } from "../../domain/referrals.service";
import { createServiceRequest, getDocumentSubject } from "./referral.documents";

/** Referrals from the gateway over GraphQL. */
export class ReferralsGraphqlService implements ReferralsService {
  constructor(private readonly gateway: GraphQLClient) {}

  async create(actor: Actor, resource: Record<string, unknown>): Promise<{ id: string }> {
    const data = await this.gateway.execute(createServiceRequest(resource), actor);
    return { id: data.createFhirServiceRequest.id };
  }

  async assertDocumentsOf(actor: Actor, patientId: string, documentIds: string[]): Promise<void> {
    const documents = await Promise.all(documentIds.map((id) => this.gateway.execute(getDocumentSubject(id), actor)));
    // The ids come from the browser: a letter that belongs to another patient must never be attached to this referral.
    const foreign = documents.some((data) => data.getFhirDocumentReference.subject?.reference !== `Patient/${patientId}`);
    if (foreign) throw new ValidationError("A referral document does not belong to this patient", { "referral.documentIds": ["validation.invalidOption"] });
  }
}
