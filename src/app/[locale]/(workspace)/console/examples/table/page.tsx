import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import {
  demoPatientsQueryConfig,
} from "@/modules/console/entities/demo-patients";
import { getDemoPatients, queryDemoPatients } from "@/modules/console/server/demo-patients";
import {
  DemoPatientsClientTable,
  DemoPatientsServerTable,
} from "@/modules/console/client/examples/demo-patients-tables";
import { DataTableSkeleton } from "@/modules/shared/client/table";
import { parseTableQuery } from "@/modules/shared/entities/table/search-params";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("table.demo.meta");
  return { title: t("title") };
}

type Props = PageProps<"/[locale]/console/examples/table">;

// The menu entry for this page needs "patient:read", and so does the page itself: hiding a link is not security.
export default function TableExamplePage(props: Props) {
  return (
    <Suspense fallback={<DataTableSkeleton columns={7} rows={10} />}>
      <GuardedTableExample {...props} />
    </Suspense>
  );
}

async function GuardedTableExample(props: Props) {
  await requirePermission("patient:read");
  return <TableExample {...props} />;
}

async function TableExample({ searchParams }: Props) {
  const t = await getTranslations("table.demo");

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-10 p-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <p className="max-w-3xl text-sm text-muted-foreground">{t("intro")}</p>
      </header>

      <section className="flex flex-col gap-3" aria-labelledby="server-table">
        <div>
          <h2 id="server-table" className="text-lg font-semibold">
            {t("serverTitle")}
          </h2>
          <p className="text-sm text-muted-foreground">{t("serverText")}</p>
        </div>
        {/* Reading searchParams is request-time work, so it streams inside Suspense (Cache Components). */}
        <Suspense fallback={<DataTableSkeleton columns={7} rows={10} />}>
          <ServerTable searchParams={searchParams} />
        </Suspense>
      </section>

      <section className="flex flex-col gap-3" aria-labelledby="client-table">
        <div>
          <h2 id="client-table" className="text-lg font-semibold">
            {t("clientTitle")}
          </h2>
          <p className="text-sm text-muted-foreground">{t("clientText")}</p>
        </div>
        <DemoPatientsClientTable rows={getDemoPatients(40)} limit={40} />
      </section>
    </div>
  );
}

async function ServerTable({ searchParams }: { searchParams: PageProps<"/[locale]/console/examples/table">["searchParams"] }) {
  // 1. Validate the URL (untrusted input), 2. fetch one page, 3. render it. The client table reads the
  // same URL itself (nuqs), so only the rows and the total are passed down.
  const query = parseTableQuery(await searchParams, demoPatientsQueryConfig);
  const { rows, rowCount } = await queryDemoPatients(query);
  return <DemoPatientsServerTable rows={rows} rowCount={rowCount} />;
}
