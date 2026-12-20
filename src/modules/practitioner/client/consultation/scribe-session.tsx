"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { KeyboardIcon, MicIcon, MicOffIcon, RotateCcwIcon, SparklesIcon, SquareIcon, UsersIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { PCM_WORKLET_CODE, float32ToPcm16, parseConversation, type Turn } from "./pcm";

type Phase = "idle" | "connecting" | "recording" | "finalizing";

/** What happens once the conversation has been told apart: the AI reads it at once, or the doctor sees it first. */
type AfterStop = "suggest" | "review";

type Review = { turns: Turn[]; language?: string; rawText?: string };

const LANGUAGE_NAMES: Record<string, string> = { en: "English", ta: "Tamil", hi: "Hindi" };

/**
 * Hears the consultation: the microphone goes straight to the diarization agent (one microphone, both voices), which
 * sends back the conversation with each line labelled Doctor or Patient once the doctor ends it. The conversation is
 * handed to `onConversation`; the AI reads it from there. If the microphone cannot be used, the doctor can type the
 * conversation instead. The doctor ends the call in one of two ways: straight to the AI's suggestions, or first to a screen
 * with the conversation as heard beside the one told apart (Doctor and Patient), and then on to the suggestions.
 */
export function ScribeSession({
  patientName,
  reading,
  onConversation,
  onSkip,
}: {
  patientName: string;
  /** The conversation has been handed over and the AI is reading it. */
  reading: boolean;
  onConversation: (turns: Turn[], source: "in_person" | "typed", language?: string, rawText?: string) => void;
  onSkip: () => void;
}) {
  const t = useTranslations("practitioner.consultation.record");
  const [phase, setPhase] = useState<Phase>("idle");
  const [heard, setHeard] = useState<string[]>([]);
  const [language, setLanguage] = useState<string | null>(null);
  const [seconds, setSeconds] = useState(0);
  const [problem, setProblem] = useState<string | null>(null);
  const [typing, setTyping] = useState(false);
  const [typed, setTyped] = useState("");
  const [muted, setMuted] = useState(false);
  const [review, setReview] = useState<Review | null>(null);

  const socket = useRef<WebSocket | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const context = useRef<AudioContext | null>(null);
  const node = useRef<AudioWorkletNode | null>(null);
  const handedOver = useRef(false);
  const afterStop = useRef<AfterStop>("suggest");
  const mutedRef = useRef(false);
  const heardLanguage = useRef<string | undefined>(undefined);
  /** Every line the speech-to-text heard, kept for storing (the state below only drives the screen). */
  const heardRaw = useRef<string[]>([]);
  const end = useRef<HTMLDivElement>(null);

  const stopCapture = useCallback(() => {
    node.current?.disconnect();
    node.current = null;
    stream.current?.getTracks().forEach((track) => track.stop());
    stream.current = null;
    void context.current?.close();
    context.current = null;
  }, []);

  const closeAll = useCallback(() => {
    stopCapture();
    const open = socket.current;
    socket.current = null;
    if (open) {
      open.onclose = null;
      open.onerror = null;
      open.onmessage = null;
      open.close();
    }
  }, [stopCapture]);

  // Never leave the microphone on when the doctor leaves the page.
  useEffect(() => closeAll, [closeAll]);

  useEffect(() => {
    if (phase !== "recording") return;
    const timer = setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => clearInterval(timer);
  }, [phase]);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [heard.length]);

  /** Muting turns the microphone's track off: the agent keeps its connection and hears silence until it is unmuted. */
  const toggleMute = () => {
    const next = !mutedRef.current;
    mutedRef.current = next;
    stream.current?.getAudioTracks().forEach((track) => {
      track.enabled = !next;
    });
    setMuted(next);
  };

  const start = async () => {
    mutedRef.current = false;
    setMuted(false);
    setProblem(null);
    setHeard([]);
    setReview(null);
    heardRaw.current = [];
    setLanguage(null);
    heardLanguage.current = undefined;
    setSeconds(0);
    handedOver.current = false;
    setPhase("connecting");
    try {
      const response = await fetch("/api/practitioner/scribe-session", { cache: "no-store" });
      if (!response.ok) throw new Error("session");
      const { token, wsUrl } = (await response.json()) as { token: string; wsUrl: string };

      const ws = new WebSocket(`${wsUrl}?token=${encodeURIComponent(token)}`);
      ws.binaryType = "arraybuffer";
      socket.current = ws;

      ws.onopen = async () => {
        try {
          const media = await navigator.mediaDevices.getUserMedia({ audio: { sampleRate: 16000, channelCount: 1, echoCancellation: true, noiseSuppression: true } });
          stream.current = media;
          const audio = new AudioContext({ sampleRate: 16000 });
          context.current = audio;
          const url = URL.createObjectURL(new Blob([PCM_WORKLET_CODE], { type: "application/javascript" }));
          await audio.audioWorklet.addModule(url);
          URL.revokeObjectURL(url);
          const worklet = new AudioWorkletNode(audio, "pcm-capture-processor");
          node.current = worklet;
          worklet.port.onmessage = (event: MessageEvent<Float32Array>) => {
            if (socket.current?.readyState === WebSocket.OPEN) socket.current.send(float32ToPcm16(event.data));
          };
          audio.createMediaStreamSource(media).connect(worklet);
          setPhase("recording");
        } catch {
          closeAll();
          setProblem(t("noMic"));
          setPhase("idle");
        }
      };

      ws.onmessage = (event: MessageEvent) => {
        if (typeof event.data !== "string") return;
        let message: { type?: string; text?: string; code?: string; transcript?: string; message?: string };
        try {
          message = JSON.parse(event.data);
        } catch {
          return;
        }
        if (message.type === "partial" && message.text) {
          heardRaw.current.push(message.text);
          setHeard((lines) => [...lines, message.text!]);
        }
        if (message.type === "language" && message.code) {
          heardLanguage.current = message.code;
          setLanguage(message.code);
        }
        if (message.type === "error") setProblem(t("agentError", { message: message.message ?? "" }));
        if (message.type === "final" && message.transcript && !handedOver.current) {
          handedOver.current = true;
          const turns = parseConversation(message.transcript);
          closeAll();
          setPhase("idle");
          const rawText = heardRaw.current.join("\n") || undefined;
          if (turns.length === 0) return;
          if (afterStop.current === "review") setReview({ turns, language: heardLanguage.current, rawText });
          else onConversation(turns, "in_person", heardLanguage.current, rawText);
        }
      };

      ws.onerror = () => {
        closeAll();
        setProblem(t("noSession"));
        setPhase("idle");
      };
      ws.onclose = () => {
        if (handedOver.current) return;
        closeAll();
        setProblem(t("closed"));
        setPhase("idle");
      };
    } catch {
      closeAll();
      setProblem(t("noSession"));
      setPhase("idle");
    }
  };

  // The microphone stops; the agent notices the silence and sends the labelled conversation.
  const stop = (mode: AfterStop) => {
    afterStop.current = mode;
    stopCapture();
    setPhase("finalizing");
  };

  const clock = `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
  const busy = phase === "connecting" || phase === "finalizing" || reading;

  // A panel that takes all the width and exactly the height left under the patient header (no overlay: the menus stay). The height is fixed, so the text boxes inside scroll instead of stretching the page.
  const frame = (label: string, children: React.ReactNode) => (
    <section aria-label={label} className="relative flex h-[calc(100svh-var(--chart-offset,11rem))] min-h-96 w-full flex-col gap-4 rounded-xl border bg-card p-4 sm:p-6">
      {children}
      {busy ? (
        // The slow steps (telling the voices apart, the AI reading) cover the panel, so it is plain that something is happening.
        <div role="status" aria-live="polite" className="absolute inset-0 z-10 grid place-items-center rounded-xl bg-card/90 p-6 backdrop-blur-[2px]">
          <div className="flex max-w-sm flex-col items-center gap-3 text-center">
            <Spinner className="size-8" />
            <p className="font-medium">{reading ? t("reading") : phase === "finalizing" ? t("stopping") : t("connecting")}</p>
          </div>
        </div>
      ) : null}
    </section>
  );

  if (review) {
    return frame(
      t("review.title"),
      <>
        <div>
          <h2 className="text-lg font-semibold">{t("review.title")}</h2>
          <p className="text-sm text-muted-foreground">{t("review.help")}</p>
        </div>
        <div className="grid min-h-0 flex-1 gap-4 md:grid-cols-2">
          <div className="flex min-h-0 flex-col gap-2">
            <h3 className="text-xs font-medium text-muted-foreground">{t("review.heard")}</h3>
            <div className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto rounded-lg border p-4 text-base">
              {heard.length === 0 ? <p className="text-muted-foreground">{t("waiting")}</p> : heard.map((line, index) => <p key={index}>{line}</p>)}
            </div>
          </div>
          <div className="flex min-h-0 flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-medium text-muted-foreground">{t("review.turns")}</h3>
              {review.language ? <Badge variant="outline">{t("language", { language: LANGUAGE_NAMES[review.language] ?? review.language })}</Badge> : null}
            </div>
            <ul className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto rounded-lg border p-3">
              {review.turns.map((turn, index) => (
                <li key={index} className={cn("rounded-lg border p-2.5", turn.speaker.toLowerCase().startsWith("doctor") ? "bg-primary/5" : "bg-card")}>
                  <p className="text-xs font-medium text-muted-foreground">{turn.speaker}</p>
                  <p className="text-sm break-words whitespace-pre-line">{turn.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
        {reading ? (
          <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
            <Spinner /> {t("reading")}
          </p>
        ) : null}
        <div className="flex flex-wrap items-center justify-center gap-3 border-t pt-4">
          <Button type="button" size="lg" disabled={reading} onClick={() => onConversation(review.turns, "in_person", review.language, review.rawText)}>
            <SparklesIcon aria-hidden="true" />
            {t("review.finish")}
          </Button>
          <Button type="button" size="lg" variant="outline" disabled={reading} onClick={() => setReview(null)}>
            <RotateCcwIcon aria-hidden="true" />
            {t("review.again")}
          </Button>
        </div>
      </>,
    );
  }

  if (typing) {
    const turns = parseConversation(typed);
    return frame(
      t("typeInstead"),
      <>
        <h2 className="text-lg font-semibold">{t("typeInstead")}</h2>
        <label htmlFor="typed-conversation" className="text-sm text-muted-foreground">
          {t("typeHelp")}
        </label>
        <Textarea id="typed-conversation" value={typed} disabled={reading} placeholder={t("typePlaceholder")} className="field-sizing-fixed min-h-0 flex-1 resize-none overflow-y-auto" onChange={(event) => setTyped(event.target.value)} />
        {reading ? (
          <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
            <Spinner /> {t("reading")}
          </p>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="lg" disabled={reading || turns.length === 0} onClick={() => onConversation(turns, "typed")}>
            <SparklesIcon aria-hidden="true" />
            {t("typeSubmit")}
          </Button>
          <Button type="button" size="lg" variant="ghost" disabled={reading} onClick={() => setTyping(false)}>
            {t("typeBack")}
          </Button>
        </div>
      </>,
    );
  }

  const live = phase === "recording" && !muted;
  return frame(
    t("title"),
    <>
      <div className="flex flex-wrap items-center gap-3">
        <span className={cn("grid size-11 place-items-center rounded-full", phase === "recording" && !muted ? "bg-destructive/10 text-destructive" : "bg-primary/10 text-primary")}>
          {muted ? <MicOffIcon className="size-6" aria-hidden="true" /> : <MicIcon className={cn("size-6", live && "motion-safe:animate-pulse")} aria-hidden="true" />}
        </span>
        <div className="min-w-0">
          <h2 className="text-lg font-semibold">{t("title")}</h2>
          <p className="text-sm text-muted-foreground">{patientName}</p>
        </div>
        <span className="ms-auto font-mono text-2xl tabular-nums">{clock}</span>
      </div>

      <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
        {busy ? <Spinner /> : null}
        {reading ? t("reading") : phase === "connecting" ? t("connecting") : phase === "finalizing" ? t("stopping") : phase === "recording" ? (muted ? t("mutedNote") : t("listening")) : null}
      </p>

      <div className="flex min-h-0 flex-1 flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-medium text-muted-foreground">{t("heard")}</h3>
          {language ? <Badge variant="outline">{t("language", { language: LANGUAGE_NAMES[language] ?? language })}</Badge> : null}
        </div>
        <div className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto rounded-lg border p-4 text-base" role="log" aria-live="polite">
          {heard.length === 0 ? <p className="text-muted-foreground">{t("waiting")}</p> : null}
          {heard.map((line, index) => (
            <p key={index}>{line}</p>
          ))}
          <div ref={end} />
        </div>
      </div>

      {problem ? (
        <p role="alert" className="text-sm text-destructive">
          {problem}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center justify-center gap-3 border-t pt-4">
        {phase === "recording" ? (
          <>
            <Button type="button" size="lg" variant={muted ? "secondary" : "outline"} aria-pressed={muted} onClick={toggleMute}>
              {muted ? <MicOffIcon aria-hidden="true" /> : <MicIcon aria-hidden="true" />}
              {muted ? t("unmute") : t("mute")}
            </Button>
            <Button type="button" variant="destructive" size="lg" onClick={() => stop("suggest")}>
              <SquareIcon aria-hidden="true" />
              {t("stop")}
            </Button>
            <Button type="button" variant="outline" size="lg" onClick={() => stop("review")}>
              <UsersIcon aria-hidden="true" />
              {t("stopReview")}
            </Button>
          </>
        ) : (
          <Button type="button" size="lg" disabled={busy} onClick={start}>
            <MicIcon aria-hidden="true" />
            {problem ? t("retry") : t("start")}
          </Button>
        )}
        <Button type="button" size="lg" variant="outline" disabled={busy || phase === "recording"} onClick={() => setTyping(true)}>
          <KeyboardIcon aria-hidden="true" />
          {t("typeInstead")}
        </Button>
        <Button type="button" size="lg" variant="ghost" disabled={busy || phase === "recording"} onClick={onSkip}>
          {t("skip")}
        </Button>
      </div>
    </>,
  );
}
