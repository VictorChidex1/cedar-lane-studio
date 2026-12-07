import { Link } from "react-router";
import { PageHeading } from "../components/ui/PageHeading";
import { serviceCatalog } from "../features/services/serviceCatalog";
import { formatDuration, formatPrice } from "../lib/formatters";

export function AdminServicesPage() {
  return (
    <div className="page-content admin-services-page">
      <PageHeading
        eyebrow="STUDIO MENU"
        title="Services"
        description="Review the prototype menu, timings and pricing shown to customers."
        action={
          <Link className="button button--quiet" to="/services">
            View public menu <span aria-hidden="true">↗</span>
          </Link>
        }
      />
      <div className="admin-service-list surface-card">
        {serviceCatalog.map((service) => (
          <article className="admin-service-row" key={service.id}>
            <img src={service.imageUrl} alt="" />
            <div className="admin-service-row__name">
              <span>{service.category}</span>
              <h2>{service.name}</h2>
            </div>
            <span className="admin-service-row__duration">
              {formatDuration(service.durationMinutes)}
            </span>
            <strong>
              {formatPrice(service.price.amount, service.price.currencyCode)}
            </strong>
            <span
              className={`admin-service-row__active${service.active ? "" : " admin-service-row__inactive"}`}
            >
              {service.active ? "Active" : "Inactive"}
            </span>
          </article>
        ))}
      </div>
    </div>
  );
}
