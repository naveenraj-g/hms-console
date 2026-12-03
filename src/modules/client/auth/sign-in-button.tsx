"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { signInWithIam } from "./auth-client";

export function SignInButton({ callbackURL = "/" }: { callbackURL?: string }) {
  const [pending, setPending] = useState(false);

  return (
    <Button
      className="w-full"
      disabled={pending}
      onClick={async () => {
        setPending(true);
        await signInWithIam(callbackURL);
        setPending(false);
      }}
    >
      {pending ? "Redirecting…" : "Sign in with DrGodly IAM"}
    </Button>
  );
}
