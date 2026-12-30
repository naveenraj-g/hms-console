"use client";
// The table object is stable while its rows change: opt out of the React Compiler's caching.
"use no memo";

import { useMemo, useState, useTransition } from "react";
import { ArrowRightLeftIcon, BedDoubleIcon, DoorOpenIcon, EyeIcon, MoreHorizontalIcon, UserCheckIcon, XIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { toast } from "@/components/ui/toast";
import { Link, useRouter } from "@/i18n/navigation";
import { StayPlaceField } from "@/modules/shared/client/admission/stay-place-field";
import { useDateTime } from "@/modules/shared/client/datetime/use-date-time";
import { FormServerError, useActionForm } from "@/modules/shared/client/forms";
import { QuickViewDrawer } from "@/modules/shared/client/quick-view";
import { DataTable, DataTableColumnHeader, DataTableToolbar, createDataTableColumnHelper, useDataTable } from "@/modules/shared/client/table";
import { StartAdmissionSchema, type Admission } from "@/modules/shared/entities/admission";
import type { ActionError } from "@/modules/shared/entities/errors";
import { humanizeCode } from "@/modules/shared/entities/humanize";
import { statusTone } from "@/modules/shared/entities/status-tone";
import { inpatientPaths } from "../entities/paths";
import { AdmissionDetails } from "./admission-details";
import type { cancelAdmissionAction, dischargeAdmissionAction, startAdmissionAction, transferAdmissionAction } from "../server/actions/admissions";
import { TransferDialog } from "./transfer-dialog";

export interface AdmissionActions {
  start: typeof startAdmissionAction;
  cancel: typeof cancelAdmissionAction;
  discharge: typeof dischargeAdmissionAction;
  transfer: typeof transferAdmissionAction;
}

type Step = { kind: "start" | "cancel" | "discharge" | "transfer"; admission: Admission };
type Result = { serverError?: ActionError; validationErrors?: unknown } | undefined;

const helper = createDataTableColumnHelper<Admission>();
const getRowId = (row: Admission) => row.id;
const dash = <span className="text-muted-foreground">-</span>;

/**
 * Inpatient stays as a table or cards. A planned stay (the doctor's request or the coordinator's plan) is admitted when the
 * patient arrives, or cancelled; a patient in the hospital is discharged. `showPatient` adds the patient's name (with a link
 * to their page) for the clinic-wide waiting list.
 */
export function AdmissionsList({ admissions, actions, showPatient, emptyKey }: { admissions: Admission[]; actions: AdmissionActions; showPatient: boolean; emptyKey: "patient" | "waiting" | "inHospital" }) {
  const t = useTranslations("inpatient.stays");
  const clock = useDateTime();
  const [step, setStep] = useState<Step | null>(null);

  const columns = useMemo(
    () =>
      helper.columns([
        ...(showPatient
          ? [
              helper.accessor((row) => row.patient.name, {
                id: "patient",
                header: ({ column }) => <DataTableColumnHeader column={column} title={t("columns.patient")} />,
                cell: (info) => (
                  <Link href={inpatientPaths.patient(info.row.original.patient.id)} className="flex flex-col underline-offset-4 hover:underline">
                    <span className="font-medium">{info.getValue()}</span>
                    <span className="text-xs text-muted-foreground">{[info.row.original.patient.identifier, info.row.original.patient.age ? t("age", { age: info.row.original.patient.age }) : ""].filter(Boolean).join(", ")}</span>
                  </Link>
                ),
                meta: { label: t("columns.patient"), card: "title" as const },
              }),
            ]
          : []),
        helper.accessor("status", {
          header: t("columns.status"),
          cell: (info) => <Badge variant={statusTone(info.getValue())}>{humanizeCode(info.getValue())}</Badge>,
          enableSorting: false,
          meta: { label: t("columns.status"), card: showPatient ? ("badge" as const) : ("title" as const) },
        }),
        helper.accessor("classCode", {
          header: t("columns.type"),
          cell: (info) => <Badge variant="outline">{t("typeValue", { code: info.getValue() || "IMP" })}</Badge>,
          enableSorting: false,
          meta: { label: t("columns.type"), card: "field" as const },
        }),
        helper.accessor((row) => row.place?.name ?? "", {
          id: "place",
          header: t("columns.place"),
          cell: (info) => info.getValue() || dash,
          enableSorting: false,
          meta: { label: t("columns.place") },
        }),
        helper.accessor("start", {
          header: ({ column }) => <DataTableColumnHeader column={column} title={t("columns.when")} />,
          cell: (info) => {
            const row = info.row.original;
            const label = row.status === "planned" ? t("plannedFor") : row.status === "in-progress" ? t("since") : t("stayed");
            return row.start ? (
              <span className="flex flex-col whitespace-nowrap">
                <span>{clock.dateTime(row.start)}</span>
                <span className="text-xs text-muted-foreground">{row.status === "finished" && row.end ? `${label} → ${clock.dateTime(row.end)}` : label}</span>
              </span>
            ) : (
              dash
            );
          },
          sortFn: "basic",
          meta: { label: t("columns.when") },
        }),
        helper.accessor("requestedAt", {
          header: t("columns.requested"),
          cell: (info) => (info.getValue() ? <span className="whitespace-nowrap">{clock.dateTime(info.getValue())}</span> : dash),
          enableSorting: false,
          meta: { label: t("columns.requested") },
        }),
        helper.accessor("reason", { header: t("columns.reason"), cell: (info) => <span className="block max-w-64 truncate">{info.getValue() || "-"}</span>, enableSorting: false, meta: { label: t("columns.reason") } }),
        helper.accessor("requestedBy", { header: t("columns.requestedBy"), cell: (info) => info.getValue() || dash, enableSorting: false, meta: { label: t("columns.requestedBy") } }),
        helper.display({
          id: "actions",
          header: () => <span className="sr-only">{t("columns.actions")}</span>,
          cell: (info) => <RowActions admission={info.row.original} onStep={setStep} />,
          enableSorting: false,
          meta: { label: t("columns.actions"), card: "footer" as const },
        }),
      ]),
    [t, clock, showPatient],
  );

  const table = useDataTable({ columns, data: admissions, getRowId });

  return (
    <>
      <DataTable
        table={table}
        label={t("title")}
        grid
        emptyState={admissions.length === 0 ? <p className="p-8 text-center text-sm text-muted-foreground">{t(`empty.${emptyKey}`)}</p> : undefined}
        toolbar={<DataTableToolbar table={table} searchPlaceholder={t("searchPlaceholder")} />}
      />
      {step?.kind === "transfer" ? (
        <TransferDialog key={`transfer-${step.admission.id}`} stay={{ encounterId: step.admission.id, patientName: step.admission.patient.name, placeName: step.admission.place?.name ?? "" }} action={actions.transfer} onClose={() => setStep(null)} />
      ) : step ? (
        <StepDialog key={`${step.kind}-${step.admission.id}`} step={step} actions={actions} onClose={() => setStep(null)} />
      ) : null}
    </>
  );
}

function RowActions({ admission, onStep }: { admission: Admission; onStep: (step: Step) => void }) {
  const t = useTranslations("inpatient.stays");
  const rowActions = useTranslations("fhirForm.rowActions");
  const [viewOpen, setViewOpen] = useState(false);
  return (
    <div className="flex items-center gap-1.5">
      {admission.status === "planned" ? (
        <Button type="button" size="sm" onClick={() => onStep({ kind: "start", admission })} aria-label={`${t("start")}: ${admission.patient.name}`} className="whitespace-nowrap">
          <UserCheckIcon aria-hidden="true" />
          {t("start")}
        </Button>
      ) : admission.status === "in-progress" ? (
        <Button type="button" size="sm" variant="outline" onClick={() => onStep({ kind: "discharge", admission })} aria-label={`${t("discharge")}: ${admission.patient.name}`} className="whitespace-nowrap">
          <DoorOpenIcon aria-hidden="true" />
          {t("discharge")}
        </Button>
      ) : null}
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button type="button" variant="ghost" size="icon-sm" aria-label={t("menu", { name: admission.patient.name })} />}>
          <MoreHorizontalIcon aria-hidden="true" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-44">
          <DropdownMenuItem onClick={() => setViewOpen(true)}>
            <EyeIcon aria-hidden="true" />
            {rowActions("quickView")}
          </DropdownMenuItem>
          {admission.status === "in-progress" ? (
            <DropdownMenuItem onClick={() => onStep({ kind: "transfer", admission })}>
              <ArrowRightLeftIcon aria-hidden="true" />
              {t("transfer")}
            </DropdownMenuItem>
          ) : null}
          {admission.status === "planned" ? (
            <DropdownMenuItem variant="destructive" onClick={() => onStep({ kind: "cancel", admission })}>
              <XIcon aria-hidden="true" />
              {t("cancel")}
            </DropdownMenuItem>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
      {/* The drawer lives outside the menu, which unmounts its items when it closes. */}
      {viewOpen ? (
        <QuickViewDrawer<Admission>
          open={viewOpen}
          onOpenChange={setViewOpen}
          endpoint={`/api/inpatient/admissions/${encodeURIComponent(admission.id)}`}
          title={t("view.title", { name: admission.patient.name })}
          reference={`Encounter/${admission.id}`}
          render={(entity) => <AdmissionDetails admission={entity} />}
        />
      ) : null}
    </div>
  );
}

function failureText(result: Result, fallback: string, codeText: (code: string) => string): string | null {
  const error = result?.serverError;
  if (!error && !result?.validationErrors) return null;
  return error ? (error.detail ?? codeText(error.code)) : fallback;
}

/** The dialog of one step: admit (with the place to change), cancel or discharge. */
function StepDialog({ step, actions, onClose }: { step: Step; actions: AdmissionActions; onClose: () => void }) {
  const t = useTranslations("inpatient.stays");
  const errors = useTranslations("errors");
  const router = useRouter();
  const [pending, start] = useTransition();
  const [problem, setProblem] = useState<string | null>(null);
  const { kind, admission } = step;

  const finish = (done: string) => {
    toast.add({ type: "success", title: done });
    onClose();
    router.refresh();
  };

  const run = (call: () => Promise<Result>, done: string) =>
    start(async () => {
      const failure = failureText(await call(), t("failed"), (code) => errors(`codes.${code}` as never));
      if (failure) return setProblem(failure);
      finish(done);
    });

  return (
    <Dialog open onOpenChange={(open) => (open ? null : onClose())}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t(`dialog.${kind}.title`, { name: admission.patient.name })}</DialogTitle>
          <DialogDescription>{t(`dialog.${kind}.description`)}</DialogDescription>
        </DialogHeader>
        {kind === "start" ? (
          <StartForm admission={admission} action={actions.start} onClose={onClose} onDone={() => finish(t("done.start"))} />
        ) : (
          <>
            {problem ? (
              <p role="alert" className="text-sm text-destructive">
                {problem}
              </p>
            ) : null}
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={onClose}>
                {t("dialog.back")}
              </Button>
              <Button
                type="button"
                variant={kind === "cancel" ? "destructive" : "default"}
                disabled={pending}
                onClick={() => run(() => (kind === "cancel" ? actions.cancel({ encounterId: admission.id }) : actions.discharge({ encounterId: admission.id })), t(`done.${kind}`))}
              >
                <BedDoubleIcon aria-hidden="true" />
                {pending ? t("working") : t(`dialog.${kind}.confirm`)}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

/** Admit a planned stay: the planned place is kept unless another is chosen (a bed taken meanwhile must be changed). */
function StartForm({ admission, action, onClose, onDone }: { admission: Admission; action: typeof startAdmissionAction; onClose: () => void; onDone: () => void }) {
  const t = useTranslations("inpatient.stays");
  const { form, handleSubmitWithAction, serverError, isPending } = useActionForm(action, StartAdmissionSchema, {
    defaultValues: { encounterId: admission.id, placeId: admission.place?.id ?? "" },
    onSuccess: onDone,
  });
  return (
    <form onSubmit={handleSubmitWithAction} noValidate className="flex flex-col gap-4">
      <FormServerError error={serverError} />
      <StayPlaceField control={form.control} name="placeId" label={t("dialog.start.place")} description={t("dialog.start.placeHint")} initialName={admission.place?.name} />
      <DialogFooter>
        <Button type="button" variant="ghost" onClick={onClose}>
          {t("dialog.back")}
        </Button>
        <Button type="submit" disabled={isPending}>
          <UserCheckIcon aria-hidden="true" />
          {isPending ? t("working") : t("dialog.start.confirm")}
        </Button>
      </DialogFooter>
    </form>
  );
}
