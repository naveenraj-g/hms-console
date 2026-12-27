import type { CareTeam, CareTeamRow } from "../../../entities/care-team";

const conceptLabel = (concept?: CareTeam["category"][number]) =>
  concept?.text || concept?.coding[0]?.display || concept?.coding[0]?.code || "";

/** The name of a care team: its own name, else its kind, else the id. */
export const careTeamName = (item: CareTeam) => item.name || conceptLabel(item.category[0]) || item.id;

/** A CareTeam as a table row: plain strings and counts the UI renders directly. */
export function toCareTeamRow(item: CareTeam): CareTeamRow {
  return {
    id: item.id,
    name: careTeamName(item),
    status: item.status,
    category: conceptLabel(item.category[0]),
    subject: item.subject.display || item.subject.reference,
    participantCount: item.participants.length,
    lastUpdated: item.lastUpdated ?? "",
  };
}
