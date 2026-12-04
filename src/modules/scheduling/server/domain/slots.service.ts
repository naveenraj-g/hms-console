import type { FhirJsonCreatable, ResourceService } from "@/modules/shared/server/fhir/resource-service";
import type { Slot, TSlotForm } from "../../entities/slot";

export type SlotSortField = "start" | "lastUpdated";

/** What the application needs from Slot data (the "port"); the tenant comes from the actor's token. */
export type SlotsService = ResourceService<Slot, TSlotForm, SlotSortField> & FhirJsonCreatable<Slot>;
