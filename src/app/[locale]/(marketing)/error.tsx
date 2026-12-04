"use client";

import { RouteError } from "@/modules/shared/client/errors/route-error";

export default function MarketingError({ error, retry }: { error: unknown; retry: () => void }) {
  return <RouteError error={error} retry={retry} />;
}
