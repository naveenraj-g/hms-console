import { ErrorActions } from "@/modules/shared/client/errors/error-actions";
import { ErrorHeader } from "@/modules/shared/client/errors/error-header";
import { ErrorView } from "@/modules/shared/client/errors/error-view";

// Shown when a page calls forbidden(): signed in, but not allowed.
export default function Forbidden() {
  return (
    <>
      <ErrorHeader />
      <main className="flex flex-1 flex-col">
        <ErrorView kind="forbidden">
          <ErrorActions />
        </ErrorView>
      </main>
    </>
  );
}
