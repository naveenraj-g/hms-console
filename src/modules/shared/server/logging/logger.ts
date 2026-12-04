import "server-only";

import { appendFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { redact } from "./redact";

export type LogLevel = "debug" | "info" | "warn" | "error";

const ORDER: Record<LogLevel, number> = { debug: 10, info: 20, warn: 30, error: 40 };
const production = process.env.NODE_ENV === "production";

const configured = process.env.LOG_LEVEL as LogLevel | undefined;
const minLevel: LogLevel = configured && configured in ORDER ? configured : production ? "info" : "debug";

/**
 * Optional daily files, one per level: `<LOG_DIR>/<level>-YYYY-MM-DD.log` (JSON lines). Meant for a
 * server you run yourself. Serverless platforms have no writable disk: leave LOG_DIR unset there and
 * collect stdout instead. Old files are not deleted (use logrotate or a cron job).
 */
const logDir = process.env.LOG_DIR;
let dirReady: Promise<unknown> | undefined;

function writeFile(level: LogLevel, line: string) {
  if (!logDir) return;
  const day = new Date().toISOString().slice(0, 10);
  dirReady ??= mkdir(logDir, { recursive: true });
  // Logging must never break a request: failures to write are ignored.
  void dirReady.then(() => appendFile(path.join(logDir, `${level}-${day}.log`), `${line}\n`)).catch(() => {});
}

function write(level: LogLevel, message: string, meta?: Record<string, unknown>) {
  if (ORDER[level] < ORDER[minLevel]) return;

  const safe = meta ? (redact(meta) as Record<string, unknown>) : undefined;
  const time = new Date().toISOString();
  const json = JSON.stringify({ time, level, message, ...safe });
  const print = level === "error" ? console.error : level === "warn" ? console.warn : console.log;

  // Production: one JSON line per entry (what log collectors expect). Development: one readable line.
  print(production ? json : `${time.slice(11, 23)} ${level.toUpperCase().padEnd(5)} ${message}${safe ? ` ${JSON.stringify(safe)}` : ""}`);
  writeFile(level, json);
}

/**
 * Server logger. Levels debug < info < warn < error; `LOG_LEVEL` sets the minimum (default info in
 * production, debug in development). Values are redacted (see redact.ts): pass ids and counts, not records.
 */
export const logger = {
  debug: (message: string, meta?: Record<string, unknown>) => write("debug", message, meta),
  info: (message: string, meta?: Record<string, unknown>) => write("info", message, meta),
  warn: (message: string, meta?: Record<string, unknown>) => write("warn", message, meta),
  error: (message: string, meta?: Record<string, unknown>) => write("error", message, meta),
};
