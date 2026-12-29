"use client";

import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { statusTone } from "@/modules/shared/entities/status-tone";
import {
  ViewConcepts,
  ViewField,
  ViewGrid,
  ViewIdentifiers,
  ViewList,
  ViewPeriod,
  ViewReference,
  ViewReferences,
  ViewSection,
} from "@/modules/shared/client/quick-view";
import { careTeamParticipantRoles, isCareTeamStatus, type CareTeam } from "../../../entities/care-team";

/** The read-only "Details" tab of a care team's quick view. */
export function CareTeamDetails({ careTeam }: { careTeam: CareTeam }) {
  const t = useTranslations("administration.careTeams");

  return (
    <div>
      <ViewSection title={t("details.team")}>
        <ViewGrid>
          <ViewField label={t("columns.name")}>{careTeam.name}</ViewField>
          <ViewField label={t("columns.status")}>
            {careTeam.status ? (
              <Badge variant={statusTone(careTeam.status === "active" ? "active" : "inactive")}>
                {isCareTeamStatus(careTeam.status) ? t(`statuses.${careTeam.status}`) : careTeam.status}
              </Badge>
            ) : null}
          </ViewField>
          <ViewField label={t("columns.category")} wide>
            <ViewConcepts values={careTeam.category} />
          </ViewField>
          <ViewField label={t("columns.subject")} wide>
            <ViewReference value={careTeam.subject} />
          </ViewField>
          <ViewField label={t("details.period")} wide>
            {careTeam.period.start || careTeam.period.end ? <ViewPeriod value={careTeam.period} /> : null}
          </ViewField>
          <ViewField label={t("details.reasons")} wide>
            <ViewConcepts values={careTeam.reasons} />
          </ViewField>
          <ViewField label={t("details.managingOrganization")} wide>
            <ViewReferences values={careTeam.managingOrganization} />
          </ViewField>
          <ViewField label={t("details.identifiers")} wide>
            <ViewIdentifiers values={careTeam.identifier} />
          </ViewField>
        </ViewGrid>
      </ViewSection>

      <ViewSection title={t("details.participants")}>
        <ViewList
          items={careTeam.participants.map((participant, index) => {
            const roles = careTeamParticipantRoles(participant);
            const hasOnBehalfOf = Boolean(participant.onBehalfOf.display || participant.onBehalfOf.reference);
            const hasPeriod = Boolean(participant.period.start || participant.period.end);
            return (
              <div key={index} className="space-y-0.5">
                <div>
                  <ViewReference value={participant.member} />
                  {roles.length > 0 ? <span className="ms-1.5 text-muted-foreground">{roles.join(", ")}</span> : null}
                </div>
                {hasOnBehalfOf || hasPeriod ? (
                  <div className="flex flex-wrap gap-x-3 text-xs text-muted-foreground">
                    {hasOnBehalfOf ? <ViewReference value={participant.onBehalfOf} /> : null}
                    {hasPeriod ? <ViewPeriod value={participant.period} /> : null}
                  </div>
                ) : null}
              </div>
            );
          })}
        />
      </ViewSection>
    </div>
  );
}
