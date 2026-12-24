"use client";

import { ErrorHeader } from "@/modules/shared/client/errors/error-header";
import { RouteError } from "@/modules/shared/client/errors/route-error";

// Last-resort boundary inside the language layout (areas below have their own, with their own navigation).
export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <>
      <ErrorHeader />
      
      <main className="flex flex-1 flex-col">
        <RouteError error={error} retry={retry} />
      </main>
    </>
  );
}
