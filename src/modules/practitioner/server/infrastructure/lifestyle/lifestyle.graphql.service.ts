import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { Lifestyle } from "@/modules/shared/entities/lifestyle";
import type { GraphQLClient } from "@/modules/shared/server/graphql";
import { readVisitEntry, readVisitLifestyle } from "@/modules/shared/server/lifestyle/lifestyle.reader";
import type { VisitLifestyleService } from "../../domain/lifestyle.service";

/** Reads the visit's lifestyle entries (Observations) from the gateway with the doctor's own token (needs `encounter:read` and `observation:read`). */
export class VisitLifestyleGraphqlService implements VisitLifestyleService {
  constructor(private readonly gateway: GraphQLClient) {}

  get(actor: Actor, appointmentId: string): Promise<Lifestyle> {
    return readVisitLifestyle(this.gateway, actor, appointmentId, { withLastVisit: true });
  }

  view(actor: Actor, appointmentId: string, entryId: string) {
    return readVisitEntry(this.gateway, actor, appointmentId, entryId);
  }
}
