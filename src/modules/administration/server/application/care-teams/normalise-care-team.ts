import type { CodeableConcept, Reference } from "@/modules/shared/entities/fhir";
import type { CareTeamCommand } from "../../domain/care-teams.service";

const hasConcept = (c: CodeableConcept): boolean =>
  Boolean(c.text.trim() || c.coding.some((item) => Boolean(item.code.trim() || item.display.trim())));

const hasRef = (r: Reference): boolean => Boolean(r.reference.trim() || r.display.trim());

/** Trims text and drops empty participants and organizations before sending to the gateway. */
export function normaliseCareTeam(command: CareTeamCommand): CareTeamCommand {
  return {
    ...command,
    name: command.name.trim(),
    subject: {
      reference: command.subject.reference.trim(),
      display: command.subject.display.trim(),
    },
    period: {
      start: command.period.start.trim(),
      end: command.period.end.trim(),
    },
    participants: command.participants
      .map((p) => ({
        ...p,
        member: { reference: p.member.reference.trim(), display: p.member.display.trim() },
        onBehalfOf: { reference: p.onBehalfOf.reference.trim(), display: p.onBehalfOf.display.trim() },
        period: { start: p.period.start.trim(), end: p.period.end.trim() },
      }))
      .filter((p) =>
        Boolean(p.role.some(hasConcept) || hasRef(p.member) || hasRef(p.onBehalfOf) || p.period.start || p.period.end),
      ),
    managingOrganization: command.managingOrganization
      .map((r) => ({ reference: r.reference.trim(), display: r.display.trim() }))
      .filter(hasRef),
  };
}
