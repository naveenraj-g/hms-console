import type { ReactNode } from "react";
import { NavigationTracker } from "@/modules/shared/client/navigation/back-link";

/** The front office: remembers where the user has been, so the back arrows of its pages go back to where they came from. */
export default function FrontOfficeLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <NavigationTracker />
      {children}
    </>
  );
}
