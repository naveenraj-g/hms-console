import type { Actor } from "@/modules/shared/entities/auth/actor";
import { ConflictError, NotFoundError, ValidationError } from "@/modules/shared/server/errors";
import type { GraphQLClient } from "@/modules/shared/server/graphql";
import { WRITE, findPerformer, instant, newSetId } from "@/modules/shared/server/vitals/write-helpers";
import { chartDayOf } from "../../../entities/stay-chart";
import { slotsOf, type MarChart, type RecordDoseInput, type WithdrawDoseInput } from "../../../entities/mar";
import { readMarChart, readPatientDispenses } from "@/modules/shared/server/mar/mar.reader";
import type { MarService } from "../../domain/mar.service";
import { StayChartGraphqlService } from "../stay-chart";
import { createAdministration, getAdministration, getStayRequest, searchDoseByIdentifier, updateAdministration } from "@/modules/shared/server/mar/mar.documents";
import { MAR_SYSTEM, dispensesOf, doseIdentifier, newAdministration, orderOf, slotInstant } from "@/modules/shared/server/mar/mar.mapping";

export class MarGraphqlService implements MarService {
  private readonly stays: StayChartGraphqlService;
  constructor(private readonly gateway: GraphQLClient) {
    this.stays = new StayChartGraphqlService(gateway);
  }

  async chart(actor: Actor, stayId: string, day: string): Promise<MarChart> {
    const stay = await this.stays.header(actor, stayId);
    if (!stay) throw new NotFoundError("No such stay");
    return readMarChart(this.gateway, actor, { id: stay.id, status: stay.status, patientId: stay.patient.id }, day);
  }

  async record(actor: Actor, input: RecordDoseInput, givenAt: string | null): Promise<void> {
    const performer = await findPerformer(this.gateway, actor);
    const stay = await this.stays.header(actor, input.stayId);
    if (!stay) throw new NotFoundError("No such stay");
    if (stay.status !== "in-progress") throw new ConflictError("The stay is not in progress: nothing can be recorded for it");

    const request = (await this.gateway.execute(getStayRequest(input.requestId), actor)).getFhirMedicationRequest;
    // The medicine must be one of THIS stay's and still ordered (a stopped or replaced order is not given any more).
    if (!request || request.encounter?.reference !== `Encounter/${input.stayId}`) throw new NotFoundError("No such medicine for this stay");
    if (request.status !== "active") throw new ConflictError("This medicine is no longer ordered");
    const order = orderOf(request);

    if (input.slot !== "") {
      // Only a dose that is really due can be recorded against a due time.
      const due = slotInstant(input.slot);
      if (!slotsOf(order, chartDayOf(due)).some((slot) => slot.key === input.slot)) throw new ValidationError("That is not a dose due for this medicine", { slot: ["validation.invalidType"] });
    }
    // A dose is recorded only for a medicine the pharmacy has handed over: without that nobody knows it reached the ward.
    const dispense = dispensesOf(await readPatientDispenses(this.gateway, actor, stay.patient.id))[input.requestId];
    if (dispense?.status !== "completed") throw new ConflictError("The pharmacy has not handed this medicine over yet");
    const identifier = doseIdentifier(input.requestId, input.slot, newSetId());
    if (input.slot !== "") {
      const existing = (await this.gateway.execute(searchDoseByIdentifier(MAR_SYSTEM, identifier), actor)).searchFhirMedicationAdministrations.medicationAdministrations;
      if (existing.some((item) => item.status !== "entered-in-error")) throw new ConflictError("This dose has already been recorded");
    }

    await this.gateway.execute(
      createAdministration(newAdministration({ order, stayId: stay.id, patientId: stay.patient.id, identifier, dispenseId: dispense.id, outcome: input.outcome, at: givenAt ?? instant(), reason: input.reason, rate: input.rate, remark: input.remark, performer })),
      actor,
      WRITE,
    );
  }

  async withdraw(actor: Actor, input: WithdrawDoseInput): Promise<void> {
    const editor = await findPerformer(this.gateway, actor);
    const stay = await this.stays.header(actor, input.stayId);
    if (!stay) throw new NotFoundError("No such stay");
    if (stay.status !== "in-progress") throw new ConflictError("The stay is not in progress: nothing can be changed");
    const found = (await this.gateway.execute(getAdministration(input.administrationId), actor)).getFhirMedicationAdministration;
    if (!found || found.context?.reference !== `Encounter/${input.stayId}` || !found.identifier?.some((identifier) => identifier.system === MAR_SYSTEM)) throw new NotFoundError("No such dose");
    // The nurse who gave it stays on the record; whoever withdraws it is added (performer is one to many).
    const performers = (found.performer ?? []).flatMap((item) => (item.actor?.reference ? [{ actor: { reference: item.actor.reference, ...(item.actor.display ? { display: item.actor.display } : {}) } }] : []));
    if (!performers.some((item) => item.actor.reference === editor.reference)) performers.push({ actor: { reference: editor.reference, ...(editor.display ? { display: editor.display } : {}) } });
    await this.gateway.execute(updateAdministration(found.id, { status: "entered-in-error", performer: performers }), actor, WRITE);
  }
}

