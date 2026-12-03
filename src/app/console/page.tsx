import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/modules/server/auth/get-session";
import { SignOutButton } from "@/modules/client/auth/sign-out-button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Console | DrGodly HMS" };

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
  if (!session) redirect("/login");

  const { user, session: s } = session;

  const rows: [string, string][] = [
    ["Name", user.name],
    ["Email", user.email],
    ["Email verified", user.emailVerified ? "Yes" : "No"],
    ["User ID", user.id],
    ["Session expires", new Date(s.expiresAt).toLocaleString()],
  ];

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Welcome, {user.name}</CardTitle>
            <Badge>Signed in</Badge>
          </div>
          <CardDescription>
            Authenticated through DrGodly IAM (authorization code + PKCE).
          </CardDescription>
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
              Back to site
            </Link>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Sections</CardTitle>
          <CardDescription>Available modules will be listed here.</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Nothing to show yet.</p>
        </CardContent>
      </Card>
    </>
  );
}
