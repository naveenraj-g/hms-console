"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Link } from "@/i18n/navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useDateTime } from "@/modules/shared/client/datetime/use-date-time";
import { humanizeCode } from "@/modules/shared/entities/humanize";
import type { ActionError } from "@/modules/shared/entities/errors";
import { statusTone } from "@/modules/shared/entities/status-tone";
import type { Discipline } from "@/modules/shared/entities/diagnostics/order";
import { laboratoryPaths } from "../entities/paths";
import { ViewReportButton } from "./report-view";
import type { LabOrder, RespondToOrderInput } from "../entities/lab-order";

type ActionResult = { serverError?: ActionError; validationErrors?: unknown } | undefined;
export type RespondAction = (input: RespondToOrderInput) => Promise<ActionResult>;

/** The sentence to show for a failed action: the reason the server gave, else the translated error code. */
function useFailureText() {
  const errors = useTranslations("errors");
  const t = useTranslations("laboratory.orders");
  return (result: ActionResult): string => {
    const error = result?.serverError;
    if (!error) return t("failed");
    const base = error.detail ?? errors(`codes.${error.code}`);
    return error.reference ? `${base} (${errors("form.reference", { reference: error.reference })})` : base;
  };
}

function DeclineDialog({ order, respond, onClose }: { order: LabOrder | null; respond: RespondAction; onClose: () => void }) {
  const t = useTranslations("laboratory.orders");
  const failure = useFailureText();
  const router = useRouter();
  const [reason, setReason] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, startTransition] = useTransition();

  const submit = () => {
    if (!order) return;
    if (!reason.trim()) return setProblem(t("decline.reasonRequired"));
    startTransition(async () => {
      const result = await respond({ requestId: order.id, decision: "rejected", reason: reason.trim() });
      if (result?.serverError || result?.validationErrors) return setProblem(failure(result));
      setReason("");
      setProblem(null);
      onClose();
      router.refresh();
    });
  };

  return (
    <Dialog open={order !== null} onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t("decline.title", { test: order?.test ?? "" })}</DialogTitle>
          <DialogDescription>{t("decline.description", { patient: order?.patient.name ?? "" })}</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="decline-reason" className="text-sm font-medium">
            {t("decline.reason")}
          </label>
          <Textarea id="decline-reason" rows={3} maxLength={300} value={reason} onChange={(event) => setReason(event.target.value)} aria-invalid={problem ? true : undefined} />
          {problem ? (
            <p role="alert" className="text-sm text-destructive">
              {problem}
            </p>
          ) : null}
        </div>
        <DialogFooter>
          <Button type="button" variant="ghost" disabled={busy} onClick={onClose}>
            {t("decline.cancel")}
          </Button>
          <Button type="button" variant="destructive" disabled={busy} onClick={submit}>
            {t("decline.confirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Rows({ orders, mode, respond, onDecline, hidePatient, discipline }: { orders: LabOrder[]; mode: "new" | "accepted" | "completed" | "rejected"; respond: RespondAction; onDecline: (order: LabOrder) => void; hidePatient: boolean; discipline: Discipline }) {
  const t = useTranslations("laboratory.orders");
  const failure = useFailureText();
  const clock = useDateTime();
  const router = useRouter();
  const [problem, setProblem] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const accept = (order: LabOrder) => {
    setBusyId(order.id);
    startTransition(async () => {
      const result = await respond({ requestId: order.id, decision: "accepted", reason: "" });
      setProblem(result?.serverError || result?.validationErrors ? failure(result) : null);
      setBusyId(null);
      router.refresh();
    });
  };

  if (orders.length === 0) return <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">{t(`empty.${mode}`)}</p>;

  return (
    <div className="flex flex-col gap-3">
      {problem ? (
        <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
          {problem}
        </p>
      ) : null}
      <div className="rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              {hidePatient ? null : <TableHead>{t("columns.patient")}</TableHead>}
              <TableHead>{t("columns.test")}</TableHead>
              <TableHead>{t("columns.priority")}</TableHead>
              <TableHead>{t("columns.doctor")}</TableHead>
              <TableHead>{t("columns.ordered")}</TableHead>
              <TableHead>{t("columns.payment")}</TableHead>
              <TableHead>{t("columns.status")}</TableHead>
              <TableHead className="w-0">
                <span className="sr-only">{t("columns.actions")}</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders.map((order) => (
              <TableRow key={order.id}>
                {hidePatient ? null : (
                  <TableCell>
                    <span className="flex flex-col">
                      <span className="font-medium">{order.patient.name}</span>
                      <span className="text-xs text-muted-foreground">{order.patient.identifier}</span>
                    </span>
                  </TableCell>
                )}
                <TableCell>
                  <span className="flex flex-col">
                    <span>{order.test}</span>
                    {order.reason ? <span className="text-xs text-muted-foreground">{order.reason}</span> : null}
                  </span>
                </TableCell>
                <TableCell>{order.priority ? humanizeCode(order.priority) : "-"}</TableCell>
                <TableCell>{order.doctor || "-"}</TableCell>
                <TableCell className="whitespace-nowrap">{clock.shortDateTime(order.orderedAt)}</TableCell>
                <TableCell>
                  <Badge variant={order.payment === "paid" ? "success" : order.payment === "awaiting" ? "warning" : "outline"}>{t(`payment.${order.payment}`)}</Badge>
                </TableCell>
                <TableCell>
                  {order.response ? (
                    <span className="flex flex-col gap-0.5">
                      {/* A finished order shows "Completed"; the lab's answer (Accepted) is what it was before. */}
                      <Badge variant={statusTone(order.completed ? "completed" : order.response.status)}>{humanizeCode(order.completed ? "completed" : order.response.status)}</Badge>
                      {order.response.reason ? <span className="text-xs text-muted-foreground">{order.response.reason}</span> : null}
                      {order.response.by ? <span className="text-xs text-muted-foreground">{t("by", { name: order.response.by })}</span> : null}
                    </span>
                  ) : (
                    <Badge variant="outline">{t("waiting")}</Badge>
                  )}
                </TableCell>
                <TableCell>
                  {mode === "new" ? (
                    <span className="flex gap-2">
                      {/* Strict prepay: accepted only when paid (the server checks again). */}
                      <Button type="button" size="sm" disabled={busyId === order.id || order.payment !== "paid"} title={order.payment !== "paid" ? t("acceptAfterPayment") : undefined} onClick={() => accept(order)}>
                        {t("accept")}
                      </Button>
                      <Button type="button" size="sm" variant="outline" disabled={busyId === order.id} onClick={() => onDecline(order)}>
                        {t("decline.open")}
                      </Button>
                    </span>
                  ) : mode === "rejected" ? null : (
                    <span className="flex gap-2">
                      {mode === "completed" ? <ViewReportButton orderId={order.id} test={order.test} /> : null}
                      <Link href={laboratoryPaths.order(discipline, order.id)} className={buttonVariants({ size: "sm", variant: "outline" })}>
                        {t("open")}
                      </Link>
                    </span>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

/** One patient's orders at a desk, sorted into To accept, Accepted, Completed and Declined. `hidePatient` leaves the patient column out when the page already names the patient. */
export function OrdersList({ orders, respond, hidePatient = false, discipline = "pathology" }: { orders: LabOrder[]; respond: RespondAction; hidePatient?: boolean; discipline?: Discipline }) {
  const t = useTranslations("laboratory.orders");
  const [declining, setDeclining] = useState<LabOrder | null>(null);
  const fresh = orders.filter((order) => !order.response);
  const accepted = orders.filter((order) => order.response?.status === "accepted" && !order.completed);
  const completed = orders.filter((order) => order.response?.status === "accepted" && order.completed);
  const declined = orders.filter((order) => order.response?.status === "rejected");

  return (
    <>
      <Tabs defaultValue="new">
        <TabsList>
          <TabsTrigger value="new">{t("tabs.new", { count: fresh.length })}</TabsTrigger>
          <TabsTrigger value="accepted">{t("tabs.accepted", { count: accepted.length })}</TabsTrigger>
          <TabsTrigger value="completed">{t("tabs.completed", { count: completed.length })}</TabsTrigger>
          <TabsTrigger value="rejected">{t("tabs.rejected", { count: declined.length })}</TabsTrigger>
        </TabsList>
        <TabsContent value="new">
          <Rows orders={fresh} mode="new" respond={respond} onDecline={setDeclining} hidePatient={hidePatient} discipline={discipline} />
        </TabsContent>
        <TabsContent value="accepted">
          <Rows orders={accepted} mode="accepted" respond={respond} onDecline={setDeclining} hidePatient={hidePatient} discipline={discipline} />
        </TabsContent>
        <TabsContent value="completed">
          <Rows orders={completed} mode="completed" respond={respond} onDecline={setDeclining} hidePatient={hidePatient} discipline={discipline} />
        </TabsContent>
        <TabsContent value="rejected">
          <Rows orders={declined} mode="rejected" respond={respond} onDecline={setDeclining} hidePatient={hidePatient} discipline={discipline} />
        </TabsContent>
      </Tabs>
      <DeclineDialog order={declining} respond={respond} onClose={() => setDeclining(null)} />
    </>
  );
}
