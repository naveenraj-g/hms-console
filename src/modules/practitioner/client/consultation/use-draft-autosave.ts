"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Soap } from "../../entities/note";
import type { ConsultationActions } from "./actions";

export type SaveState = "idle" | "saving" | "saved" | "error" | "conflict";

const DELAY_MS = 1200;

/**
 * Saves the SOAP draft a moment after the doctor stops typing, one request at a time. It only ever writes the
 * draft on the HMS server: nothing reaches the patient record until the note is accepted. If someone saved the note
 * somewhere else in between, the server answers CONFLICT and nothing is overwritten.
 */
export function useDraftAutosave({ noteId, soap, version, save }: { noteId: number | null; soap: Soap; version: number; save: ConsultationActions["saveDraft"] }) {
  const [state, setState] = useState<SaveState>("idle");
  const latest = useRef(soap);
  const saved = useRef(JSON.stringify(soap));
  const known = useRef(version);
  const running = useRef(false);

  const flush = useCallback(async (): Promise<boolean> => {
    if (noteId === null || running.current) return false;
    running.current = true;
    try {
      // Keep going while the doctor typed more during the request.
      while (JSON.stringify(latest.current) !== saved.current) {
        const body = latest.current;
        setState("saving");
        const result = await save({ noteId, soap: body, expectedVersion: known.current });
        if (result?.data === undefined) {
          setState(result?.serverError?.code === "CONFLICT" ? "conflict" : "error");
          return false;
        }
        known.current = result.data;
        saved.current = JSON.stringify(body);
      }
      setState("saved");
      return true;
    } finally {
      running.current = false;
    }
  }, [noteId, save]);

  useEffect(() => {
    latest.current = soap;
    if (noteId === null || JSON.stringify(soap) === saved.current) return;
    const timer = setTimeout(() => void flush(), DELAY_MS);
    return () => clearTimeout(timer);
  }, [soap, noteId, flush]);

  /** Saves now and says whether the draft on the server is the one on screen (used before accepting). */
  const flushNow = useCallback(async () => {
    if (JSON.stringify(latest.current) === saved.current) return true;
    return flush();
  }, [flush]);

  /** Takes what the server has as the saved draft (after a reload, or when a note starts with text already in it). */
  const adopt = useCallback((next: Soap, nextVersion: number) => {
    latest.current = next;
    saved.current = JSON.stringify(next);
    known.current = nextVersion;
    setState("idle");
  }, []);

  return { state, flushNow, retry: () => void flush(), adopt };
}
