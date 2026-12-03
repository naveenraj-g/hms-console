import type { Metadata } from "next";
import { Suspense } from "react";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { Link, redirect } from "@/i18n/navigation";
import { getSession } from "@/modules/shared/server/auth/get-session";
import { SignOutButton } from "@/modules/shared/client/auth/sign-out-button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth.console.meta");
  return { title: t("title") };
}

export default function ConsolePage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-6 p-6">
      <Suspense fallback={<Skeleton className="h-80 w-full" />}>
        <Account />
      </Suspense>
    </main>
  );
}

async function Account() {
  const session = await getSession();
  const locale = await getLocale();
  if (!session) redirect({ href: "/", locale });

  const t = await getTranslations("auth.console");
  const format = await getFormatter();
  const { user, session: s } = session!;

  const rows: [string, string][] = [
    [t("rows.name"), user.name],
    [t("rows.email"), user.email],
    [t("rows.emailVerified"), user.emailVerified ? t("yes") : t("no")],
    [t("rows.userId"), user.id],
    [t("rows.sessionExpires"), format.dateTime(new Date(s.expiresAt), { dateStyle: "medium", timeStyle: "short" })],
  ];

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>{t("welcome", { name: user.name })}</CardTitle>
            <Badge>{t("badge")}</Badge>
          </div>
          <CardDescription>{t("subtitle")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
            {rows.map(([label, value]) => (
              <div key={label} className="contents">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="break-all font-medium">{value}</dd>
              </div>
            ))}
          </dl>
          <div className="flex items-center gap-3">
            <SignOutButton />
            <Link href="/" className="text-sm underline underline-offset-4">
              {t("backToSite")}
            </Link>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("sectionsTitle")}</CardTitle>
          <CardDescription>{t("sectionsText")}</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">{t("sectionsEmpty")}</p>
        </CardContent>
      </Card>
    </>
  );
}
