import type { Metadata } from "next";
import { PageHeader } from "@/modules/client/marketing/page-header";
import { ModuleDirectory } from "@/modules/client/marketing/module-directory";
import { modules } from "@/modules/shared/marketing/modules-data";

export const metadata: Metadata = {
  title: "Modules | DrGodly HMS",
  description: "Every DrGodly HMS module, grouped by department, with the FHIR resources each one uses.",
};

export default function ModulesPage() {
  return (
    <>
      <PageHeader
        title="Hospital modules"
        intro={`${modules.length} modules across seven areas of the hospital. They share one patient record, so you can start with a few and add others later.`}
      />
      <div className="mx-auto w-full max-w-6xl px-5">
        <ModuleDirectory showSummary />
      </div>
    </>
  );
}
