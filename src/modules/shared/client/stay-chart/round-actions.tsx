"use client";

import { useState } from "react";
import { EyeIcon, MoreHorizontalIcon, PencilIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Link } from "@/i18n/navigation";
import { useDateTime } from "@/modules/shared/client/datetime/use-date-time";
import { QuickViewDrawer, ViewField, ViewGrid, ViewSection } from "@/modules/shared/client/quick-view";
import { choiceLabel } from "@/modules/shared/client/vitals/choice-label";
import { ROUND_CHOICES, ROUND_FIELDS, ROUND_NOTES, chartDayOf, shiftOf, type Round } from "@/modules/shared/entities/stay-chart";

/** One round, read only: when, which shift, who wrote it (name and references), and everything that was recorded. */
function RoundDetails({ round }: { round: Round }) {
  const t = useTranslations("stayChart");
  const tf = useTranslations("stayChart.fields");
  const tv = useTranslations("vitals");
  const clock = useDateTime();
  const filled = ROUND_FIELDS.filter((field) => round.values[field.name] !== "");

  return (
    <>
      <ViewSection title={t("view.round")}>
        <ViewGrid>
          <ViewField label={t("time")}>{clock.dateTime(round.recordedAt)}</ViewField>
          <ViewField label={t("shift")}>{t(`shifts.${shiftOf(round.recordedAt)}`)}</ViewField>
          <ViewField label={t("view.chartDay")}>{chartDayOf(round.recordedAt)}</ViewField>
        </ViewGrid>
      </ViewSection>
      <ViewSection title={t("view.writtenBy")}>
        {round.takenBy ? (
          <ViewGrid>
            <ViewField label={t("view.name")}>{round.takenBy.name || null}</ViewField>
            <ViewField label={t("view.references")}>
              <span className="flex flex-col font-mono text-xs">
                {round.takenBy.references.map((reference) => (
                  <span key={reference}>{reference}</span>
                ))}
              </span>
            </ViewField>
          </ViewGrid>
        ) : (
          <p className="text-sm text-muted-foreground">{t("view.noPerformer")}</p>
        )}
      </ViewSection>
      {round.changedBy.length > 0 ? (
        <ViewSection title={t("view.changedBy")}>
          <ViewGrid>
            {round.changedBy.map((person) => (
              <ViewField key={person.references.join()} label={person.name || t("view.name")}>
                <span className="font-mono text-xs">{person.references.join(", ")}</span>
              </ViewField>
            ))}
          </ViewGrid>
        </ViewSection>
      ) : null}
      <ViewSection title={t("view.recorded")}>
        <ViewGrid>
          {filled.map((field) => (
            <ViewField key={field.name} label={tf(field.name)}>
              {round.values[field.name]} {field.unit}
            </ViewField>
          ))}
          {ROUND_CHOICES.filter((choice) => round.values[choice.name] !== "").map((choice) => (
            <ViewField key={choice.name} label={tf(choice.name)}>
              {choiceLabel(tv, round.values[choice.name])}
            </ViewField>
          ))}
          {ROUND_NOTES.filter((note) => round.values[note.name] !== "").map((note) => (
            <ViewField key={note.name} label={tf(note.name)}>
              <span className="whitespace-pre-wrap">{round.values[note.name]}</span>
            </ViewField>
          ))}
        </ViewGrid>
      </ViewSection>
    </>
  );
}

/**
 * The "⋯" menu of one round: Quick view (details, who wrote it, the FHIR Observations) and, when `editHref` is given (the nurse,
 * while the stay is open), Change. `viewBase` is the route that answers a round (`<viewBase>/<round id>?day=`): each app has its own.
 */
export function RoundActions({ viewBase, day, round, editHref }: { viewBase: string; day: string; round: Round; editHref?: string }) {
  const t = useTranslations("stayChart");
  const rowActions = useTranslations("fhirForm.rowActions");
  const clock = useDateTime();
  const [viewOpen, setViewOpen] = useState(false);
  const taken = clock.dateTime(round.recordedAt);

  return (
    <div className="flex justify-end">
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button type="button" variant="ghost" size="icon-sm" aria-label={t("view.menu", { time: taken })} />}>
          <MoreHorizontalIcon />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-44">
          <DropdownMenuItem onClick={() => setViewOpen(true)}>
            <EyeIcon /> {rowActions("quickView")}
          </DropdownMenuItem>
          {editHref ? (
            <DropdownMenuItem render={<Link href={editHref} />}>
              <PencilIcon /> {t("edit")}
            </DropdownMenuItem>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
      {viewOpen ? (
        <QuickViewDrawer<Round>
          open={viewOpen}
          onOpenChange={setViewOpen}
          endpoint={`${viewBase}/${encodeURIComponent(round.id)}?day=${encodeURIComponent(day)}`}
          title={t("view.title", { time: taken })}
          reference={t("view.reference", { id: round.id })}
          render={(entity) => <RoundDetails round={entity} />}
        />
      ) : null}
    </div>
  );
}
