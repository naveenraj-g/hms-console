/** Small tube-cap shaped marker used to colour-code a module category. */
export function CapMarker({ color, className = "" }: { color: string; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block h-4 w-2.5 shrink-0 rounded-t-[5px] rounded-b-[2px] ${className}`}
      style={{ backgroundColor: color }}
    />
  );
}
