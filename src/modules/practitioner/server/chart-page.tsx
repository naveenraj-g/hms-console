import "server-only";

import { notFound } from "next/navigation";
import { FormServerError, FreshOnNavigation } from "@/modules/shared/client/forms";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";
import { loadForPage } from "@/modules/shared/server/errors/page-query";
import { ChartWorkspace } from "../client/chart-workspace";
import { ConsultationWorkspace } from "../client/consultation/consultation-workspace";
import { periodOf, type Visit } from "../entities/chart";
import { acceptNoteAction, addItemAction, analyzeNoteAction, saveDraftAction, startNoteAction, updateItemAction } from "./actions/notes";
import { getNoteController } from "./interface-adapters/notes";
import { getMyVisitController } from "./interface-adapters/visits";
import { getClinicToday, getInpatientVisits } from "./mock/worklist";
import { PractitionerGate } from "./practitioner-gate";

/** One encounter's chart. Check order: permission first, then whether the encounter exists. */
export async function ChartPage({ params, kind }: { params: Promise<{ id: string }>; kind: Visit["kind"] }) {
  const { id } = await params;
  await requirePermission(kind === "inpatient" ? "practitioner-inpatients:read" : "practitioner-appointments:read");

  return (
    <PractitionerGate>
      {async (doctor) => {
        // Outpatients are this doctor's real appointments; the ward round is still a demo.
        const visit = kind === "inpatient" ? getInpatientVisits().find((item) => item.id === id) : await getMyVisitController(doctor.id, id);
        if (!visit) notFound();
        const period = periodOf(visit.start, getClinicToday());

        if (kind === "outpatient") {
          // The doctor's consultation note lives on the HMS server; the page only hands over what it has now.
          const note = await loadForPage(() => getNoteController(id));
          if (note.error) return <FormServerError error={note.error} />;
          return (
            <FreshOnNavigation resetKey={id}>
              <ConsultationWorkspace
                visit={visit}
                appointmentId={id}
                period={period}
                initialNote={note.data}
                actions={{ start: startNoteAction, saveDraft: saveDraftAction, addItem: addItemAction, updateItem: updateItemAction, analyze: analyzeNoteAction, accept: acceptNoteAction }}
              />
            </FreshOnNavigation>
          );
        }

        return (
          // A new visit to the page starts with an empty form.
          <FreshOnNavigation resetKey={id}>
            <ChartWorkspace visit={visit} doctor={doctor.name} period={period} />
          </FreshOnNavigation>
        );
      }}
    </PractitionerGate>
  );
}
