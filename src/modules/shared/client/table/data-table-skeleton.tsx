import { useTranslations } from "next-intl";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

/** Placeholder with the same shape as a table. Use it as the `<Suspense>` fallback for a table page. */
export function DataTableSkeleton({ columns = 5, rows = 10 }: { columns?: number; rows?: number }) {
  const t = useTranslations("table.states");

  return (
    <div className="flex w-full flex-col gap-3" aria-busy="true">
      <Skeleton className="h-8 w-64" />
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              {Array.from({ length: columns }, (_, i) => (
                <TableHead key={i}>
                  <Skeleton className="h-4 w-20" />
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {Array.from({ length: rows }, (_, r) => (
              <TableRow key={r} className="hover:bg-transparent">
                {Array.from({ length: columns }, (_, c) => (
                  <TableCell key={c}>
                    <Skeleton className={c === 0 ? "h-4 w-16" : "h-4 w-full max-w-40"} />
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <p role="status" className="sr-only">
        {t("loading")}
      </p>
    </div>
  );
}
