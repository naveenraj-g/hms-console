import type { CareTeam } from "../../../entities/care-team";
import { careTeamName } from "./care-team.presenter";

/** A CareTeam as offered in a picker. */
export interface CareTeamOption {
  /** FHIR reference, "CareTeam/123". */
  reference: string;
  name: string;
}

export const toCareTeamOption = (team: CareTeam): CareTeamOption => ({
  reference: `CareTeam/${team.id}`,
  name: careTeamName(team),
});
