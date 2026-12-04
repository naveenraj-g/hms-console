import { AuthButton } from "@/modules/shared/client/auth/auth-button";
import { ErrorActions } from "@/modules/shared/client/errors/error-actions";
import { ErrorHeader } from "@/modules/shared/client/errors/error-header";
import { ErrorView } from "@/modules/shared/client/errors/error-view";

// Shown when a page calls unauthorized(): no valid session (for example it expired).
export default function Unauthorized() {
  return (
    <>
      <ErrorHeader />
      <main className="flex flex-1 flex-col">
        <ErrorView kind="unauthorized">
          <AuthButton mode="signin" />
          <ErrorActions console={false} primary={false} />
        </ErrorView>
      </main>
    </>
  );
}
