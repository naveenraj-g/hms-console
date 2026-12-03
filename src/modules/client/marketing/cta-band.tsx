import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function CtaBand({ signedIn }: { signedIn: boolean }) {
  return (
    <section className="mx-auto w-full max-w-6xl px-5 py-8">
      <div className="flex flex-col items-start justify-between gap-6 rounded-xl bg-(--dg-primary) p-8 text-white md:flex-row md:items-center md:p-10">
        <div className="space-y-2">
          <h2 className="text-2xl font-bold md:text-3xl">
            {signedIn ? "You're signed in." : "Already part of the hospital team?"}
          </h2>
          <p className="max-w-xl text-white/85">
            {signedIn
              ? "Open the console to see your account and the sections available to you."
              : "Sign in with your DrGodly account to open the console."}
          </p>
        </div>
        <Link
          href={signedIn ? "/console" : "/login"}
          className={cn(buttonVariants({ size: "lg", variant: "secondary" }), "shrink-0")}
        >
          {signedIn ? "Open console" : "Sign in"}
        </Link>
      </div>
    </section>
  );
}
