import { ErrorActions } from "@/modules/shared/client/errors/error-actions";
import { ErrorHeader } from "@/modules/shared/client/errors/error-header";
import { ErrorView } from "@/modules/shared/client/errors/error-view";

// Unmatched URLs and notFound() outside the marketing and console areas, so it brings its own top bar.
export default function NotFound() {
  return (
    <>
      <ErrorHeader />
      <main className="flex flex-1 flex-col">
        <ErrorView kind="notFound">
          <ErrorActions />
        </ErrorView>
      </main>
    </>
  );
}
