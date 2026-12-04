import type { FhirJsonCreatable, ResourceService } from "@/modules/shared/server/fhir/resource-service";
import type { Coverage, TCoverageForm } from "../../entities/coverage";

export type CoverageSortField = "lastUpdated";

/** What the application needs from Coverage data (the "port"); the tenant comes from the actor's token. */
export type CoveragesService = ResourceService<Coverage, TCoverageForm, CoverageSortField> & FhirJsonCreatable<Coverage>;
