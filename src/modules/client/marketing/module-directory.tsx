import Link from "next/link";
import { modulesByCategory } from "@/modules/shared/marketing/modules-data";
import { CapMarker } from "./cap-marker";

/** Ruled directory of every module, grouped by department. */
export function ModuleDirectory({ showSummary = false }: { showSummary?: boolean }) {
  return (
    <div className="divide-y divide-(--dg-line) border-y border-(--dg-line)">
      {modulesByCategory().map(({ category, items }) => (
        <section
          key={category.id}
          aria-labelledby={`cat-${category.id}`}
          className="grid gap-6 py-8 md:grid-cols-[minmax(0,17rem)_1fr] md:gap-12"
        >
          <div className="space-y-2">
            <h3 id={`cat-${category.id}`} className="flex items-center gap-3 text-xl font-semibold">
              <CapMarker color={category.cap} />
              {category.name}
            </h3>
            <p className="text-sm text-(--dg-muted)">{category.blurb}</p>
          </div>

          <ul className={showSummary ? "grid gap-x-10 gap-y-5 sm:grid-cols-2" : "flex flex-wrap gap-x-6 gap-y-2"}>
            {items.map((m) => (
              <li key={m.slug}>
                <Link
                  href={`/modules/${m.slug}`}
                  className="font-medium underline decoration-(--dg-line) underline-offset-4 hover:decoration-(--dg-primary)"
                >
                  {m.name}
                </Link>
                {showSummary && <p className="mt-1 text-sm text-(--dg-muted)">{m.summary}</p>}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
