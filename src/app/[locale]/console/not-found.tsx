import { ErrorActions } from "@/modules/shared/client/errors/error-actions";
import { ErrorView } from "@/modules/shared/client/errors/error-view";

// Renders inside the console layout, so the console navigation stays visible.
export default function ConsoleNotFound() {
  return (
    <ErrorView kind="notFound">
      <ErrorActions />
    </ErrorView>
  );
}
