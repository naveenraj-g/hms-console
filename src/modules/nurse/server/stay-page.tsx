import "server-only";

import { notFound } from "next/navigation";
import { FormServerError, FreshOnNavigation } from "@/modules/shared/client/forms";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";
import { loadForPage } from "@/modules/shared/server/errors/page-query";
import { StayWorkspace } from "../client/stay-workspace";
import { NurseGate } from "./nurse-gate";
import { recordDoseAction, withdrawDoseAction } from "./actions/mar";
import { getStayChartController, getStayController } from "./interface-adapters/stay-chart";

/** One patient's chart for one chart day (`?day=`, default the one the clinic is in now). Check order: permission, the stay, the rounds. */
export async function StayPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ day?: string }> }) {
  const { id } = await params;
  const { day } = await searchParams;
  await requirePermission("nurse-inpatient:read");

  return (
    <NurseGate>
      {async () => {
        const stay = await loadForPage(() => getStayController(id));
        if (stay.error) return <FormServerError error={stay.error} />;
        if (!stay.data) notFound();

        const chart = await loadForPage(() => getStayChartController(id, day));
        if (chart.error) return <FormServerError error={chart.error} />;

        return (
          <FreshOnNavigation resetKey={`${id}/${chart.data.day}`}>
            <StayWorkspace stay={stay.data} chart={chart.data} marActions={{ record: recordDoseAction, withdraw: withdrawDoseAction }} />
          </FreshOnNavigation>
        );
      }}
    </NurseGate>
  );
}
