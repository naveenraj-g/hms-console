"use client";

import { useEffect, useRef, useState } from "react";
import { ActivityIcon, MicIcon, PauseIcon, PlayIcon, SparklesIcon, SquareIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { SCRIBE_DIALOGS, SCRIBE_LANGUAGE_NAMES, SCRIBE_LINE_SECONDS, SCRIBE_PLAN, type ScribeLanguage } from "../entities/scribe";

const BARS = Array.from({ length: 28 }, (_, index) => index);

/**
 * DEMO of an ambient AI scribe: it "listens" to both voices (a scripted conversation appears line by line, nothing is
 * recorded and the microphone is never opened), shows what it picks up, and when the doctor ends the encounter it
 * "writes" the note and hands over to `onDone`, which fills in the chart for review.
 */
export function ScribePanel({ patientName, onDone }: { patientName: string; onDone: () => void }) {
  const t = useTranslations("practitioner.chart.scribe");
  // English or Tamil, chosen once when the encounter starts (this component only mounts then, so it is never prerendered).
  const [language] = useState<ScribeLanguage>(() => (Math.random() < 0.5 ? "en" : "ta"));
  const dialog = SCRIBE_DIALOGS[language];
  const [seconds, setSeconds] = useState(0);
  const [paused, setPaused] = useState(false);
  const [writing, setWriting] = useState(false);
  const end = useRef<HTMLDivElement>(null);

  const active = !paused && !writing;
  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => clearInterval(timer);
  }, [active]);

  // The latest callback, so a re-render of the chart never restarts the wait.
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  });
  useEffect(() => {
    if (!writing) return;
    const timer = setTimeout(() => done.current(), 2800);
    return () => clearTimeout(timer);
  }, [writing]);

  const shown = Math.min(dialog.length, Math.floor(seconds / SCRIBE_LINE_SECONDS) + (seconds > 0 ? 1 : 0));
  const speaker = shown > 0 ? dialog[shown - 1].who : null;
  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [shown]);

  const { vitals, findings, diagnoses, orders, medicines, habits } = SCRIBE_PLAN;
  const picked = [
    ...(shown >= 7 ? [{ kind: "vitals", text: `BP ${vitals.systolic}/${vitals.diastolic}, pulse ${vitals.pulse}` }] : []),
    ...(shown >= 4 ? [{ kind: "habits", text: `alcohol ${habits.alcohol.answer}, smoking ${habits.smoking.answer}` }] : []),
    ...(shown >= 7 ? findings.filter((item) => item.presence === "present").map((item) => ({ kind: "finding", text: item.name })) : []),
    ...(shown >= 9 ? diagnoses.map((item) => ({ kind: "diagnosis", text: item.item.name })) : []),
    ...(shown >= 9 ? medicines.map((item) => ({ kind: "medicine", text: item.name })) : []),
    ...(shown >= 9 ? orders.map((item) => ({ kind: "order", text: item.item.name })) : []),
  ];

  const clock = `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

  return (
    <section aria-label={t("title")} className="mx-auto flex w-full max-w-3xl flex-col gap-4 rounded-xl border bg-card p-4">
      <div className="flex flex-wrap items-center gap-3">
        <span className="grid size-9 place-items-center rounded-full bg-primary/10 text-primary">
          <SparklesIcon className="size-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h2 className="font-semibold">{writing ? t("writing") : paused ? t("paused") : t("listening")}</h2>
          <p className="text-sm text-muted-foreground">{patientName}</p>
        </div>
        <span className="ms-auto font-mono text-lg tabular-nums" aria-live="off">
          {clock}
        </span>
      </div>

      <div className="flex flex-col items-center gap-3 rounded-lg bg-muted/50 py-5">
        <div className="flex items-center gap-6">
          {(["doctor", "patient"] as const).map((who) => (
            <div key={who} className="flex flex-col items-center gap-1">
              <span
                className={cn(
                  "grid size-14 place-items-center rounded-full border-2 transition-colors",
                  speaker === who && active ? "border-primary bg-primary text-primary-foreground motion-safe:animate-pulse" : "border-border bg-card text-muted-foreground",
                )}
              >
                <MicIcon className="size-6" aria-hidden="true" />
              </span>
              <span className="text-xs text-muted-foreground">{t(who)}</span>
            </div>
          ))}
        </div>
        <div className="flex h-8 items-center gap-0.5" aria-hidden="true">
          {BARS.map((bar) => (
            <span
              key={bar}
              className={cn("w-1 rounded-full bg-primary/70", active ? "motion-safe:animate-pulse" : "opacity-30")}
              style={{ height: `${30 + ((bar * 37) % 70)}%`, animationDelay: `${(bar % 7) * 120}ms` }}
            />
          ))}
        </div>
      </div>

      <div className="grid gap-4 @min-[40rem]/chart:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-medium text-muted-foreground">{t("transcript")}</h3>
            <Badge variant="outline">{t("heard", { language: SCRIBE_LANGUAGE_NAMES[language] })}</Badge>
          </div>
          <div className="flex h-56 flex-col gap-2 overflow-y-auto rounded-lg border p-3 text-sm" role="log" aria-live="polite">
            {shown === 0 ? <p className="text-muted-foreground">{t("waiting")}</p> : null}
            {dialog.slice(0, shown).map((line, index) => (
              <p key={index}>
                <span className={cn("font-medium", line.who === "doctor" ? "text-primary" : "text-violet-600 dark:text-violet-400")}>{t(line.who)}: </span>
                {line.text}
              </p>
            ))}
            <div ref={end} />
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <h3 className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <ActivityIcon className="size-3.5" aria-hidden="true" />
            {t("picked")}
          </h3>
          <ul className="flex flex-wrap content-start gap-1.5">
            {picked.length === 0 ? <li className="text-sm text-muted-foreground">{t("nothingPicked")}</li> : null}
            {picked.map((item) => (
              <li key={`${item.kind}-${item.text}`}>
                <Badge variant="secondary" className="h-auto whitespace-normal py-0.5 text-start">
                  <span className="text-muted-foreground">{t(`kind.${item.kind as "vitals"}`)}</span> {item.text}
                </Badge>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 border-t pt-4">
        <Button type="button" variant="outline" disabled={writing} onClick={() => setPaused((value) => !value)}>
          {paused ? <PlayIcon aria-hidden="true" /> : <PauseIcon aria-hidden="true" />}
          {paused ? t("resume") : t("pause")}
        </Button>
        <Button type="button" variant="destructive" size="lg" disabled={writing || seconds === 0} onClick={() => setWriting(true)}>
          <SquareIcon aria-hidden="true" />
          {t("end")}
        </Button>
      </div>
    </section>
  );
}
