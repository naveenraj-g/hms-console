"use client";

import { useMemo, type ReactNode } from "react";
import { FileNestProvider } from "@filenest-fs/react";

/**
 * Lets everything below it upload files straight to FileNest from the browser. The server decides what is
 * allowed: before each upload the provider asks `tokenUrl` (POST, with `tokenBody`, which only names WHAT the
 * upload is for, such as a patient id) for a short-lived token that already fixes the folder, the file types and
 * the sizes. The browser never holds the API key and cannot choose the folder or the limits.
 * `projectId` and `baseUrl` come from a Server Component (`fileNestBrowserConfig()`).
 */
export function FileUploadProvider({
  projectId,
  baseUrl,
  tokenUrl,
  tokenBody,
  children,
}: {
  projectId: string;
  baseUrl: string;
  tokenUrl: string;
  tokenBody?: Record<string, unknown>;
  children: ReactNode;
}) {
  const body = JSON.stringify(tokenBody ?? {});
  const tokenFetcher = useMemo(
    () => async () => {
      const response = await fetch(tokenUrl, { method: "POST", headers: { "content-type": "application/json" }, body });
      if (!response.ok) throw new Error(`Upload token refused (${response.status})`);
      return (await response.json()) as { token: string; expiresAt: string };
    },
    [tokenUrl, body],
  );

  return (
    <FileNestProvider projectId={projectId} baseUrl={baseUrl} tokenFetcher={tokenFetcher}>
      {children}
    </FileNestProvider>
  );
}
