import { Clock3 } from "lucide-react";
import { Link, useParams } from "react-router";
import { ErrorState, LoadingState } from "../components/ui/StatusPanel";
import { NotFoundPage } from "./NotFoundPage";
import { formatDuration, formatPrice } from "../lib/formatters";
import { useServices } from "../hooks/useCatalog";

export function ServiceDetailsPage() {
  const { serviceSlug } = useParams();
  const { state, services, error, reload } = useServices();
  const service = services.find((entry) => entry.slug === serviceSlug);

  if (state === "loading") {
    return (
      <div className="page-content">
        <LoadingState label="Loading this service…" />
      </div>
    );
  }

  if (state === "error") {
    return (
      <div className="page-content">
        <ErrorState
          message={error}
          onRetry={() => void reload()}
          title="Service unavailable"
        />
      </div>
    );
  }

  if (!service) return <NotFoundPage />;

  return (
    <div className="page-content service-detail-page">
      <Link className="service-back-link" to="/services">
        ← All services
      </Link>
      <article className="service-detail surface-card">
        <div className="service-detail__image-wrap">
          <img src={service.imageUrl} alt={service.imageAlt} />
        </div>
        <div className="service-detail__content">
          <p className="eyebrow">{service.category.toUpperCase()} SERVICE</p>
          <h1>{service.name}</h1>
          <p className="service-detail__description">{service.description}</p>
          <div className="service-detail__facts">
            <span>
              <Clock3 aria-hidden="true" size={17} />{" "}
              {formatDuration(service.durationMinutes)}
            </span>
            <strong>
              {formatPrice(service.price.amount, service.price.currencyCode)}
            </strong>
          </div>
          {service.active ? (
            <Link
              className="button button--primary"
              to={`/booking?serviceId=${service.id}`}
            >
              Book this service <span aria-hidden="true">↗</span>
            </Link>
          ) : (
            <p className="service-unavailable" role="status">
              This service is not currently available to book.
            </p>
          )}
        </div>
      </article>
    </div>
  );
}
