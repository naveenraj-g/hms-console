import "server-only";

import { Suspense } from "react";
import { ArrowLeftIcon } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "@/i18n/navigation";
import { FormServerError } from "@/modules/shared/client/forms";
import { DataTableSkeleton } from "@/modules/shared/client/table";
import { humanizeCode } from "@/modules/shared/entities/humanize";
import { parseTableQuery } from "@/modules/shared/entities/table/search-params";
import { matchesList, readListFilter, type UrlParams } from "@/modules/shared/entities/table/url-filters";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";
import { loadForPage } from "@/modules/shared/server/errors/page-query";
import { AdmissionsHome } from "../client/admissions-home";
import { AdmissionsList } from "../client/admissions-list";
import { BedsTable } from "../client/beds-table";
import { NewAdmission } from "../client/new-admission";
import { PatientsTable } from "../client/patients-table";
import { BED_FILTER_STATES } from "../entities/beds";
import { inpatientPatientsQueryConfig } from "../entities/inpatient-patient";
import { inpatientPaths } from "../entities/paths";
import { cancelAdmissionAction, createAdmissionAction, dischargeAdmissionAction, startAdmissionAction, transferAdmissionAction } from "./actions/admissions";
import { setBedStatusAction } from "./actions/beds";
import { BedsHierarchy } from "../client/beds-hierarchy";
import { ViewToggle } from "@/modules/shared/client/hierarchy/view-toggle";
import { listBedsController } from "./interface-adapters/beds";
import { getInpatientPatientController, listInpatientPatientsController } from "./interface-adapters/patients";
import { listInHospitalController, listPatientAdmissionsController, listPlannedAdmissionsController } from "./interface-adapters/admissions";
import { InpatientGate } from "./inpatient-gate";

const ADMISSIONS = "inpatient-admissions:read";
const BEDS = "inpatient-beds:read";
type SearchParams = Promise<UrlParams>;

const actions = { start: startAdmissionAction, cancel: cancelAdmissionAction, discharge: dischargeAdmissionAction, transfer: transferAdmissionAction };

async function Header({ area }: { area: "admissions" | "beds" }) {
  const t = await getTranslations(`inpatient.${area}`);
  return (
    <header className="flex flex-col gap-1">
      <h1 className="text-2xl font-semibold">{t("title")}</h1>
      <p className="max-w-2xl text-sm text-muted-foreground">{t("intro")}</p>
    </header>
  );
}

/** The coordinator's admissions: stays waiting for a bed, and the patients to admit directly. */
export async function AdmissionsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-6">
      <Header area="admissions" />
      <Suspense fallback={<DataTableSkeleton columns={6} rows={8} />}>
        <Home searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Home({ searchParams }: { searchParams: SearchParams }) {
  await requirePermission(ADMISSIONS);
  const query = parseTableQuery(await searchParams, inpatientPatientsQueryConfig);
  return (
    <InpatientGate>
      {async () => {
        const [waiting, inHospital, patients] = await Promise.all([loadForPage(listPlannedAdmissionsController), loadForPage(listInHospitalController), loadForPage(() => listInpatientPatientsController(query))]);
        if (waiting.error) return <FormServerError error={waiting.error} />;
        if (inHospital.error) return <FormServerError error={inHospital.error} />;
        if (patients.error) return <FormServerError error={patients.error} />;
        return <AdmissionsHome waiting={waiting.data} inHospital={inHospital.data} actions={actions} patients={<PatientsTable rows={patients.data.rows} rowCount={patients.data.rowCount} />} />;
      }}
    </InpatientGate>
  );
}

/** One patient: every stay they had or have, and admitting them directly. */
export function PatientAdmissionsPage({ params }: { params: Promise<{ patientId: string }> }) {
  return (
    <div className="mx-auto w-full max-w-7xl p-6">
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <PatientStays params={params} />
      </Suspense>
    </div>
  );
}

async function PatientStays({ params }: { params: Promise<{ patientId: string }> }) {
  const { patientId } = await params;
  await requirePermission(ADMISSIONS);
  const t = await getTranslations("inpatient.patient");
  return (
    <InpatientGate>
      {async () => {
        const [patient, stays] = await Promise.all([loadForPage(() => getInpatientPatientController(patientId)), loadForPage(() => listPatientAdmissionsController(patientId))]);
        if (patient.error) return <FormServerError error={patient.error} />;
        if (stays.error) return <FormServerError error={stays.error} />;
        const person = patient.data;
        return (
          <div className="flex flex-col gap-6">
            <header className="flex flex-wrap items-end justify-between gap-3">
              <div className="flex flex-col gap-2">
                <Link href={inpatientPaths.admissions} className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground underline-offset-4 hover:underline">
                  <ArrowLeftIcon className="size-4" aria-hidden="true" />
                  {t("back")}
                </Link>
                <h1 className="text-2xl font-semibold">{person.name}</h1>
                <p className="text-sm text-muted-foreground">{[person.identifier, person.gender ? humanizeCode(person.gender) : "", person.age ? t("years", { age: person.age }) : ""].filter(Boolean).join(" · ")}</p>
              </div>
              <NewAdmission patient={{ id: person.id, name: person.name }} action={createAdmissionAction} />
            </header>
            <AdmissionsList admissions={stays.data} actions={actions} showPatient={false} emptyKey="patient" />
          </div>
        );
      }}
    </InpatientGate>
  );
}

/** The wards, rooms and beds and who is in each. */
export async function BedsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-6">
      <Header area="beds" />
      <Suspense fallback={<DataTableSkeleton columns={5} rows={8} />}>
        <Beds searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Beds({ searchParams }: { searchParams: SearchParams }) {
  await requirePermission(BEDS);
  // The filters are in the address; the server applies them before it sends the rows.
  const query = await searchParams;
  const t = await getTranslations("inpatient.beds");
  // The hierarchy is the first view; the table is one click away. Only the table has filters.
  const view = query.view === "table" ? "table" : "tree";
  const status = readListFilter(query, "status", BED_FILTER_STATES);
  const kind = readListFilter(query, "kind", ["wa", "ro", "bd"]);
  return (
    <InpatientGate>
      {async () => {
        const result = await loadForPage(listBedsController);
        if (result.error) return <FormServerError error={result.error} />;
        // Only a bed has a status, so a status filter leaves wards and rooms out.
        const toggle = (
          <ViewToggle
            label={t("view")}
            current={view}
            options={[
              { id: "tree", label: t("tree"), href: "?view=tree" },
              { id: "table", label: t("table"), href: "?view=table" },
            ]}
          />
        );
        if (view === "tree") {
          return (
            <div className="flex flex-col gap-4">
              <div>{toggle}</div>
              <BedsHierarchy rows={result.data} statusAction={setBedStatusAction} transferAction={transferAdmissionAction} />
            </div>
          );
        }
        // A bed inside a room is part of the room, so the table lists the room only.
        const rows = result.data.filter((row) => !row.inRoom && matchesList(row.kind, kind) && (status.length === 0 || (row.kind !== "wa" && matchesList(row.occupancy, status))));
        return (
          <div className="flex flex-col gap-4">
            <div>{toggle}</div>
            <BedsTable rows={rows} action={setBedStatusAction} />
          </div>
        );
      }}
    </InpatientGate>
  );
}
