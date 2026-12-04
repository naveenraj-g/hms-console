import { ErrorActions } from "@/modules/shared/client/errors/error-actions";
import { ErrorView } from "@/modules/shared/client/errors/error-view";

export default function MarketingNotFound() {
  return (
    <ErrorView kind="notFound">
      <ErrorActions />
    </ErrorView>
  );
}
