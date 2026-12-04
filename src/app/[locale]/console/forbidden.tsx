import { ErrorActions } from "@/modules/shared/client/errors/error-actions";
import { ErrorView } from "@/modules/shared/client/errors/error-view";

export default function ConsoleForbidden() {
  return (
    <ErrorView kind="forbidden">
      <ErrorActions />
    </ErrorView>
  );
}
