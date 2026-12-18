"use client";

import { useId, useState } from "react";
import { Textarea } from "@/components/ui/textarea";

const toLines = (text: string): string[] =>
  text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

/**
 * A list typed one entry per line. The text being typed is kept here, so a new empty line (the Enter key) is not
 * swallowed while typing; when the list is changed from outside (the doctor used an AI suggestion), the text follows.
 */
export function LinesField({ label, hint, value, disabled, onChange }: { label: string; hint?: string; value: string[]; disabled?: boolean; onChange: (lines: string[]) => void }) {
  const id = useId();
  const [text, setText] = useState(value.join("\n"));
  const [seen, setSeen] = useState(value);

  // The list was changed from outside: show it, unless it is what was typed (after Enter, "a\n" and ["a"] are the same list).
  if (seen !== value) {
    setSeen(value);
    if (JSON.stringify(toLines(text)) !== JSON.stringify(value)) setText(value.join("\n"));
  }

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <Textarea
        id={id}
        value={text}
        disabled={disabled}
        rows={Math.max(2, Math.min(8, value.length + 1))}
        aria-describedby={hint ? `${id}-hint` : undefined}
        onChange={(event) => {
          setText(event.target.value);
          onChange(toLines(event.target.value));
        }}
      />
      {hint ? (
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
