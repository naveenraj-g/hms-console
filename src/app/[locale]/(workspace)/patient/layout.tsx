import { Suspense } from "react";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";

async function PatientPortalGate({ children }: { children: React.ReactNode }) {
  await requirePermission("patient:read");
  return <>{children}</>;
}

/** Requires `patient:read` for every route under `/patient`. */
export default function PatientLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense>
      <PatientPortalGate>{children}</PatientPortalGate>
    </Suspense>
  );
}
