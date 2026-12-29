"use client";

import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import {
  ViewConcept,
  ViewConcepts,
  ViewContactPoints,
  ViewField,
  ViewGrid,
  ViewIdentifiers,
  ViewList,
  ViewReference,
  ViewSection,
} from "@/modules/shared/client/quick-view";
import { humanizeCode } from "@/modules/shared/entities/humanize";
import type { DeviceDefinition } from "../../../entities/device-definition";

/** The read-only "Details" tab of a device definition's quick view. */
export function DeviceDefinitionDetails({ definition }: { definition: DeviceDefinition }) {
  const f = useTranslations("administration.deviceDefinitions.form");

  return (
    <div>
      <ViewSection title={f("tabs.basic")}>
        <ViewGrid>
          <ViewField label={f("basic.deviceName")} wide>
            <ViewList
              items={definition.deviceName.map((d, index) => (
                <span key={index} className="inline-flex flex-wrap items-center gap-2">
                  <span>{d.name}</span>
                  {d.type ? <Badge variant="secondary">{humanizeCode(d.type)}</Badge> : null}
                </span>
              ))}
            />
          </ViewField>
          <ViewField label={f("basic.type")} wide>
            <ViewConcept value={definition.type} />
          </ViewField>
          <ViewField label={f("basic.manufacturerString")}>{definition.manufacturerString}</ViewField>
          <ViewField label={f("basic.manufacturerReference")}>
            <ViewReference value={definition.manufacturerReference} />
          </ViewField>
          <ViewField label={f("basic.modelNumber")}>{definition.modelNumber}</ViewField>
          <ViewField label={f("basic.version")}>
            {definition.version.length > 0 ? definition.version.join(", ") : null}
          </ViewField>
          <ViewField label={f("basic.owner")}>
            <ViewReference value={definition.owner} />
          </ViewField>
          <ViewField label={f("basic.parentDevice")}>
            <ViewReference value={definition.parentDevice} />
          </ViewField>
          <ViewField label={f("basic.safety")} wide>
            <ViewConcepts values={definition.safety} />
          </ViewField>
          <ViewField label={f("basic.note")} wide>
            {definition.note ? <span className="whitespace-pre-line">{definition.note}</span> : null}
          </ViewField>
        </ViewGrid>
      </ViewSection>

      <ViewSection title={f("tabs.capabilities")}>
        <ViewGrid>
          <ViewField label={f("capabilities.specialization")} wide>
            <ViewList
              items={definition.specialization.map((s, index) => (
                <span key={index} className="inline-flex flex-wrap items-center gap-2">
                  <span>{s.systemType}</span>
                  {s.version ? <span className="text-xs text-muted-foreground">v{s.version}</span> : null}
                </span>
              ))}
            />
          </ViewField>
          <ViewField label={f("capabilities.capability")} wide>
            <ViewList
              items={definition.capability.map((c, index) => (
                <div key={index} className="space-y-1">
                  <ViewConcept value={c.type} />
                  {c.description.length > 0 ? (
                    <div className="text-xs text-muted-foreground">
                      <ViewConcepts values={c.description} />
                    </div>
                  ) : null}
                </div>
              ))}
            />
          </ViewField>
        </ViewGrid>
      </ViewSection>

      <ViewSection title={f("tabs.udi")}>
        <ViewGrid>
          <ViewField label={f("udi.udiDeviceIdentifier")} wide>
            <ViewList
              items={definition.udiDeviceIdentifier.map((u, index) => (
                <div key={index} className="space-y-0.5 text-sm">
                  <span className="font-mono">{u.deviceIdentifier}</span>
                  {u.issuer || u.jurisdiction ? (
                    <p className="text-xs text-muted-foreground">
                      {[u.issuer, u.jurisdiction].filter(Boolean).join(" · ")}
                    </p>
                  ) : null}
                </div>
              ))}
            />
          </ViewField>
          <ViewField label={f("udi.contact")} wide>
            <ViewContactPoints values={definition.contact} />
          </ViewField>
          <ViewField label={f("udi.onlineInformation")}>{definition.onlineInformation}</ViewField>
          <ViewField label={f("udi.url")}>{definition.url}</ViewField>
        </ViewGrid>
      </ViewSection>

      <ViewSection title={f("tabs.identifiers")}>
        <ViewIdentifiers values={definition.identifier} />
      </ViewSection>
    </div>
  );
}
