import "server-only";

import { notFound, unstable_rethrow } from "next/navigation";
import { FormServerError, FreshOnNavigation } from "@/modules/shared/client/forms";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";
import { loadForPage } from "@/modules/shared/server/errors/page-query";
import { ConsultationWorkspace } from "../client/consultation/consultation-workspace";
import { emptyChart, periodOf, type Visit } from "../entities/chart";
import type { Admission } from "@/modules/shared/entities/admission";
import { requestAdmissionAction } from "./actions/admissions";
import { acceptNoteAction, addItemAction, analyzeNoteAction, saveDraftAction, startNoteAction, updateItemAction } from "./actions/notes";
import { getMyStayController, getOpenAdmissionController } from "./interface-adapters/admissions";
import { getNoteController, getStayNoteController } from "./interface-adapters/notes";
import { getMyVisitController } from "./interface-adapters/visits";
import { getVisitLifestyleController } from "./interface-adapters/lifestyle";
import { getVisitVitalsController } from "./interface-adapters/vitals";
import { getClinicToday } from "./mock/worklist";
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

/** An inpatient stay as the chart screen's header knows a visit: the patient, when the stay began, why, and where the patient is. */
function visitFromStay(stay: Admission): Visit {
  const gender = stay.patient.gender;
  return {
    id: stay.id,
    kind: "inpatient",
    patient: {
      id: stay.patient.id,
      name: stay.patient.name,
      identifier: stay.patient.identifier || undefined,
      gender: gender === "male" || gender === "female" || gender === "other" ? gender : "unknown",
      age: stay.patient.age ? Number(stay.patient.age) : undefined,
    },
    start: stay.start || stay.requestedAt,
    reason: stay.reason,
    ward: stay.place?.name,
    chart: emptyChart(stay.status === "finished" ? "finished" : "in-progress"),
  };
}

/** One encounter's chart. Check order: permission first, then whether the encounter exists. */
export async function ChartPage({ params, kind }: { params: Promise<{ id: string }>; kind: Visit["kind"] }) {
  const { id } = await params;
  await requirePermission(kind === "inpatient" ? "practitioner-inpatients:read" : "practitioner-appointments:read");

  return (
    <PractitionerGate>
      {async (doctor) => {
        if (kind === "inpatient") {
          // An inpatient stay (the inpatient Encounter) this doctor asked for; any other id is "not found".
          const found = await loadForPage(() => getMyStayController(doctor.id, id));
          if (found.error) return <FormServerError error={found.error} />;
          const stay = found.data;
          const note = await loadForPage(() => getStayNoteController(id));
          if (note.error) return <FormServerError error={note.error} />;
          return (
            <FreshOnNavigation resetKey={id}>
              <ConsultationWorkspace
                visit={visitFromStay(stay)}
                appointmentId=""
                period="today"
                initialNote={note.data}
                vitals={null}
                lifestyle={null}
                actions={{ start: startNoteAction, saveDraft: saveDraftAction, addItem: addItemAction, updateItem: updateItemAction, analyze: analyzeNoteAction, accept: acceptNoteAction }}
                admitAction={requestAdmissionAction}
                openAdmission={null}
                stay={{ id, status: stay.status, readOnly: stay.status !== "in-progress", start: stay.start || stay.requestedAt }}
              />
            </FreshOnNavigation>
          );
        }

        // Outpatients are this doctor's real appointments.
        const visit = await getMyVisitController(doctor.id, id);
        if (!visit) notFound();
        const period = periodOf(visit.start, getClinicToday());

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
      }}
    </PractitionerGate>
  );
}
