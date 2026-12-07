import { Link } from "react-router";
import { EmptyState } from "../components/ui/StatusPanel";

export function NotFoundPage() {
  return (
    <main className="standalone-state">
      <EmptyState
        icon="404"
        title="We couldn’t find that page"
        description="The link may have moved. Let’s get you back to the studio."
        action={
          <Link className="button button--primary" to="/">
            Back to home
          </Link>
        }
      />
    </main>
  );
}
