import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { Vitals } from "@/modules/shared/entities/vitals";
import type { GraphQLClient } from "@/modules/shared/server/graphql";
import { readVisitReading, readVisitVitals } from "@/modules/shared/server/vitals/vitals.reader";
import type { VisitVitalsService } from "../../domain/vitals.service";

/** Reads the visit's vitals (Observations) from the gateway with the doctor's own token (needs `encounter:read` and `observation:read`). */
export class VisitVitalsGraphqlService implements VisitVitalsService {
  constructor(private readonly gateway: GraphQLClient) {}

  get(actor: Actor, appointmentId: string): Promise<Vitals> {
    return readVisitVitals(this.gateway, actor, appointmentId, { withLastVisit: true });
  }

  view(actor: Actor, appointmentId: string, readingId: string) {
    return readVisitReading(this.gateway, actor, appointmentId, readingId);
  }
}
