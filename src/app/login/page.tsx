import { SignInButton } from "@/modules/client/auth/sign-in-button";

export default function LoginPage() {
  return (
    <main className="flex min-h-svh items-center justify-center p-6">
      <div className="w-full max-w-sm space-y-6 text-center">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold">HMS Console</h1>
          <p className="text-sm text-muted-foreground">
            Sign in with your DrGodly account to continue.
          </p>
        </div>
        <SignInButton callbackURL="/" />
      </div>
    </main>
  );
}
