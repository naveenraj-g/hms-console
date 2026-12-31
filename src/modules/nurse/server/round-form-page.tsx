import "server-only";

import { notFound } from "next/navigation";
import { getLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { FormServerError, FreshOnNavigation } from "@/modules/shared/client/forms";
import { clinicClock } from "@/modules/shared/entities/datetime";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";
import { loadForPage } from "@/modules/shared/server/errors/page-query";
import { RoundForm } from "../client/round-form";
import { nursePaths } from "../entities/paths";
import { CHART_DAY, currentChartDay } from "../entities/stay-chart";
import { NurseGate } from "./nurse-gate";
import { saveRoundAction } from "./actions/stay-chart";
import { getStayChartController, getStayController } from "./interface-adapters/stay-chart";

const TABS = ["vitals", "bedside", "notes", "intake", "shift", "medicines"];

/** Add a round (`roundId` absent) or change one, on a page of its own. Check order: permission, the stay, the round. */
export async function RoundFormPage({ params, searchParams }: { params: Promise<{ id: string; roundId?: string }>; searchParams: Promise<{ day?: string; tab?: string; mode?: string }> }) {
  const { id, roundId } = await params;
  const query = await searchParams;
  await requirePermission(roundId ? "observation:update" : "observation:create");
  const day = query.day && CHART_DAY.test(query.day) ? query.day : currentChartDay();
  const tab = query.tab && TABS.includes(query.tab) ? query.tab : "vitals";

  return (
    <NurseGate>
      {async () => {
        const stay = await loadForPage(() => getStayController(id));
        if (stay.error) return <FormServerError error={stay.error} />;
        if (!stay.data) notFound();
        // A stay that is over is read only: back to the chart, which says so.
        if (stay.data.status !== "in-progress") redirect({ href: nursePaths.stay(id, { day, tab }), locale: await getLocale() });

        let round = null;
        if (roundId) {
          const chart = await loadForPage(() => getStayChartController(id, day));
          if (chart.error) return <FormServerError error={chart.error} />;
          round = chart.data.rounds.find((item) => item.id === roundId) ?? null;
          if (!round) notFound();
        }
        // A round that holds nothing but a shift report is changed in the shift form.
        const mode = query.mode === "shift" || (round !== null && round.values.shiftReport !== "" && Object.entries(round.values).every(([name, value]) => name === "shiftReport" || value === "")) ? "shift" : "full";

        return (
          <FreshOnNavigation resetKey={`${id}/${roundId ?? "new"}/${mode}`}>
            <RoundForm stayId={id} patient={{ name: stay.data.patient.name, identifier: stay.data.patient.identifier }} round={round} mode={mode} day={day} tab={tab} openedAt={clinicClock.custom(new Date(), "yyyy-MM-dd'T'HH:mm:ssxxx")} action={saveRoundAction} />
          </FreshOnNavigation>
        );
      }}
    </NurseGate>
  );
}
