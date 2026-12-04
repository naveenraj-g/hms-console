import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

export type ErrorKind = "notFound" | "error" | "forbidden" | "unauthorized";

const STATUS: Record<ErrorKind, number> = { notFound: 404, error: 500, forbidden: 403, unauthorized: 401 };

/**
 * A heartbeat line: a normal trace with one beat for "page missing" kinds, flat for hard failures.
 * Decorative only, so it is hidden from assistive technology.
 */
function Pulse({ flat, className }: { flat: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 240 40" fill="none" aria-hidden="true" className={cn("h-10 w-60 text-primary", className)}>
      <path
        d={flat ? "M0 20H240" : "M0 20H84L96 20L104 6L116 34L126 14L132 20H240"}
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
        className={flat ? "opacity-40" : undefined}
      />
    </svg>
  );
}

/**
 * Shared body of every error screen. Pure presentation: the caller decides which kind it is
 * and passes the actions (links or buttons) as children.
 */
export function ErrorView({
  kind,
  reference,
  children,
  className,
}: {
  kind: ErrorKind;
  /** Error digest, so support can find the matching server log. */
  reference?: string;
  children?: React.ReactNode;
  className?: string;
}) {
  const t = useTranslations("errors");
  const status = STATUS[kind];

  return (
    <section
      aria-labelledby="error-title"
      className={cn("mx-auto flex w-full max-w-xl flex-1 flex-col items-start justify-center gap-6 px-6 py-16", className)}
    >
      <p className="font-mono text-7xl font-semibold tabular-nums tracking-tight text-foreground/90 sm:text-8xl">{status}</p>
      <Pulse flat={kind === "error"} />
      <div className="flex flex-col gap-2">
        <h1 id="error-title" className="text-2xl font-semibold tracking-tight text-balance">
          {t(`${kind}.title`)}
        </h1>
        <p className="max-w-prose text-pretty text-muted-foreground">{t(`${kind}.description`)}</p>
      </div>
      {children ? <div className="flex flex-wrap items-center gap-3">{children}</div> : null}
      {reference ? (
        <p className="text-sm text-muted-foreground">
          {t("reference")}: <code className="select-all rounded bg-muted px-1.5 py-0.5 font-mono text-xs">{reference}</code>
        </p>
      ) : null}
    </section>
  );
}
