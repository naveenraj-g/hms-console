import { Suspense } from "react";
import { headers } from "next/headers";
import Link from "next/link";
import { auth } from "@/modules/server/auth/auth";
import { SignInButton } from "@/modules/client/auth/sign-in-button";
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

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-6 p-6">
      <Suspense fallback={<Skeleton className="h-80 w-full" />}>
        <AuthStatus />
      </Suspense>
    </main>
  );
}

async function AuthStatus() {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>HMS Console</CardTitle>
            <Badge variant="secondary">Signed out</Badge>
          </div>
          <CardDescription>
            Sign in with your DrGodly account to continue. New here? You can
            create an account on the sign-in page.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <SignInButton callbackURL="/" />
        </CardContent>
      </Card>
    );
  }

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
          <SignOutButton />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Sections</CardTitle>
          <CardDescription>
            Available modules will be listed here.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Nothing to show yet.{" "}
            <Link href="/login" className="underline">
              Login page
            </Link>
          </p>
        </CardContent>
      </Card>
    </>
  );
}
