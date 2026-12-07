import { useState } from "react";
import { PageHeading } from "../components/ui/PageHeading";
import { ErrorState, LoadingState } from "../components/ui/StatusPanel";
import { ServiceCard } from "../features/services/ServiceCard";
import {
  serviceCategories,
  type ServiceCategory,
} from "../features/services/serviceCatalog";
import { useServices } from "../hooks/useCatalog";

type CategoryFilter = "All" | ServiceCategory;

export function ServicesPage() {
  const [category, setCategory] = useState<CategoryFilter>("All");
  const { state, services, error, reload } = useServices();

  const visibleServices =
    category === "All"
      ? services
      : services.filter((service) => service.category === category);

  return (
    <div className="services-page">
      <div className="page-content">
        <PageHeading
          eyebrow="CARE, AT YOUR OWN PACE"
          title="Services"
          description="Thoughtful hair, beauty and wellbeing services, with room to find what feels right for you."
        />

        {state === "loading" ? <LoadingState label="Loading services…" compact /> : null}

        {state === "error" ? (
          <ErrorState
            message={error}
            onRetry={() => void reload()}
            title="Services unavailable"
          />
        ) : null}

        {state === "ready" ? (
          <>
            <div
              className="service-filters"
              role="group"
              aria-label="Filter services by category"
            >
              {(["All", ...serviceCategories] as CategoryFilter[]).map((item) => (
                <button
                  aria-pressed={category === item}
                  className={`service-filter${category === item ? " service-filter--active" : ""}`}
                  key={item}
                  onClick={() => setCategory(item)}
                  type="button"
                >
                  {item}
                </button>
              ))}
            </div>
            <p className="service-results-count" aria-live="polite">
              {visibleServices.length}{" "}
              {visibleServices.length === 1 ? "service" : "services"}
            </p>
            {visibleServices.length > 0 ? (
              <div className="service-grid service-grid--catalogue">
                {visibleServices.map((service) => (
                  <ServiceCard key={service.id} service={service} />
                ))}
              </div>
            ) : (
              <div className="service-empty" role="status">
                There are no active services in this category right now.
              </div>
            )}
          </>
        ) : null}
      </div>
    </div>
  );
}
