"use client";

import { useState } from "react";
import { BedDoubleIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { useRouter } from "@/i18n/navigation";
import { AdmissionDialog } from "@/modules/shared/client/admission/admission-dialog";
import type { AdmissionMode } from "@/modules/shared/entities/admission";
import type { createAdmissionAction } from "../server/actions/admissions";

/** Both choices: the patient will come later (planned), or is here now (admitted at once). */
const MODES: readonly AdmissionMode[] = ["planned", "now"];

/** The coordinator admits this patient directly, without a doctor's request. */
export function NewAdmission({ patient, action }: { patient: { id: string; name: string }; action: typeof createAdmissionAction }) {
  const t = useTranslations("inpatient.patient");
  const router = useRouter();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button type="button" onClick={() => setOpen(true)}>
        <BedDoubleIcon aria-hidden="true" />
        {t("newAdmission")}
      </Button>
      <AdmissionDialog
        open={open}
        onOpenChange={setOpen}
        patient={patient}
        modes={MODES}
        action={action}
        onDone={() => {
          toast.add({ type: "success", title: t("saved") });
          router.refresh();
        }}
      />
    </>
  );
}
