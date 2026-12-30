import "server-only";

import { notFound, unstable_rethrow } from "next/navigation";
import { FormServerError, FreshOnNavigation } from "@/modules/shared/client/forms";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";
import { loadForPage } from "@/modules/shared/server/errors/page-query";
import { ChartWorkspace } from "../client/chart-workspace";
import { ConsultationWorkspace } from "../client/consultation/consultation-workspace";
import { periodOf, type Visit } from "../entities/chart";
import { requestAdmissionAction } from "./actions/admissions";
import { acceptNoteAction, addItemAction, analyzeNoteAction, saveDraftAction, startNoteAction, updateItemAction } from "./actions/notes";
import { getOpenAdmissionController } from "./interface-adapters/admissions";
import { getNoteController } from "./interface-adapters/notes";
import { getMyVisitController } from "./interface-adapters/visits";
import { getVisitLifestyleController } from "./interface-adapters/lifestyle";
import { getVisitVitalsController } from "./interface-adapters/vitals";
import { getClinicToday, getInpatientVisits } from "./mock/worklist";
import { PractitionerGate } from "./practitioner-gate";

/**
 * What the nurse recorded for the visit, or null when it cannot be read (no permission, or the gateway is down).
 * Reading the vitals must never keep the doctor from writing the note, so any failure here only hides the tab's content.
 */
async function readVitals(appointmentId: string) {
  try {
    return await getVisitVitalsController(appointmentId);
  } catch (error) {
    unstable_rethrow(error);
    return null;
  }
}

/** The patient's open inpatient stay, or null when there is none or it cannot be read (then the Admit button is simply offered). */
async function readOpenAdmission(patientId: string) {
  try {
    return await getOpenAdmissionController(patientId);
  } catch (error) {
    unstable_rethrow(error);
    return null;
  }
}

/** The lifestyle entries the nurse recorded, or null when they cannot be read: like the vitals, a failure only hides the tab's content. */
async function readLifestyle(appointmentId: string) {
  try {
    return await getVisitLifestyleController(appointmentId);
  } catch (error) {
    unstable_rethrow(error);
    return null;
  }
}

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
          const [note, vitals, lifestyle, openAdmission] = await Promise.all([loadForPage(() => getNoteController(id)), readVitals(id), readLifestyle(id), readOpenAdmission(visit.patient.id)]);
          if (note.error) return <FormServerError error={note.error} />;
          return (
            <FreshOnNavigation resetKey={id}>
              <ConsultationWorkspace
                visit={visit}
                appointmentId={id}
                period={period}
                initialNote={note.data}
                vitals={vitals}
                lifestyle={lifestyle}
                actions={{ start: startNoteAction, saveDraft: saveDraftAction, addItem: addItemAction, updateItem: updateItemAction, analyze: analyzeNoteAction, accept: acceptNoteAction }}
                admitAction={requestAdmissionAction}
                openAdmission={openAdmission}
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
