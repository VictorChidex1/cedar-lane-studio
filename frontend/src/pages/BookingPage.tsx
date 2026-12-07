import { Clock3 } from "lucide-react";
import { Link, useSearchParams } from "react-router";
import { PageHeading } from "../components/ui/PageHeading";
import { getActiveServices } from "../features/services/serviceCatalog";
import { getBookableTeamMemberById } from "../features/team/teamMembers";
import { formatDuration, formatPrice } from "../lib/formatters";

export function BookingPage() {
  const [searchParams] = useSearchParams();
  const activeServices = getActiveServices();
  const requestedServiceId = searchParams.get("serviceId");
  const requestedStaffId = searchParams.get("staffId");
  const selectedService = activeServices.find(
    (service) => service.id === requestedServiceId,
  );
  const selectedStaff = getBookableTeamMemberById(requestedStaffId);
  const bookingPathForService = (serviceId: string) => {
    const params = new URLSearchParams({ serviceId });
    if (selectedStaff) params.set("staffId", selectedStaff.id);
    return `/booking?${params.toString()}`;
  };

  return (
    <div className="page-content booking-page">
      <PageHeading
        eyebrow="YOUR NEXT VISIT"
        title="Book an appointment"
        description={
          selectedStaff
            ? `Choose a service to explore appointments with ${selectedStaff.name}.`
            : "Start by choosing the service you have in mind."
        }
      />
      {requestedStaffId && !selectedStaff ? (
        <p className="booking-notice" role="status">
          That team member isn’t currently available to book. Choose an active
          service below.
        </p>
      ) : null}
      {selectedService ? (
        <section
          className="booking-selection surface-card"
          aria-labelledby="selected-service-title"
        >
          <img src={selectedService.imageUrl} alt={selectedService.imageAlt} />
          <div className="booking-selection__content">
            <p className="eyebrow">
              SELECTED SERVICE · {selectedService.category.toUpperCase()}
            </p>
            <h2 id="selected-service-title">{selectedService.name}</h2>
            <p>{selectedService.description}</p>
            {selectedStaff ? (
              <p className="booking-selected-staff">
                With {selectedStaff.name} · {selectedStaff.role}
              </p>
            ) : null}
            <div className="booking-selection__facts">
              <span>
                <Clock3 aria-hidden="true" size={16} />{" "}
                {formatDuration(selectedService.durationMinutes)}
              </span>
              <strong>
                {formatPrice(
                  selectedService.price.amount,
                  selectedService.price.currencyCode,
                )}
              </strong>
            </div>
            <p className="booking-next-step">
              Choose a time in the next step. Appointment availability will
              connect here when the booking backend is ready.
            </p>
            <Link
              className="text-link"
              to={
                selectedStaff
                  ? `/booking?staffId=${selectedStaff.id}`
                  : "/services"
              }
            >
              Change service
            </Link>
          </div>
        </section>
      ) : (
        <>
          {requestedServiceId ? (
            <p className="booking-notice" role="status">
              That service isn’t currently available. Choose an active service
              below.
            </p>
          ) : null}
          {selectedStaff ? (
            <div className="booking-staff-note">
              <img src={selectedStaff.imageUrl} alt="" />
              <div>
                <span>YOUR PREFERRED TEAM MEMBER</span>
                <strong>{selectedStaff.name}</strong>
                <p>{selectedStaff.role}</p>
              </div>
              <Link className="text-link" to="/booking">
                Change
              </Link>
            </div>
          ) : null}
          <div className="service-grid service-grid--booking">
            {activeServices.map((service) => (
              <article className="booking-option surface-card" key={service.id}>
                <img
                  className="booking-option__image"
                  src={service.imageUrl}
                  alt={service.imageAlt}
                  loading="lazy"
                />
                <div className="booking-option__content">
                  <span className="booking-option__category">
                    {service.category}
                  </span>
                  <h2>{service.name}</h2>
                  <p>{service.description}</p>
                </div>
                <div className="booking-option__footer">
                  <span>
                    <Clock3 aria-hidden="true" size={15} />{" "}
                    {formatDuration(service.durationMinutes)}
                  </span>
                  <strong>
                    {formatPrice(
                      service.price.amount,
                      service.price.currencyCode,
                    )}
                  </strong>
                </div>
                <Link
                  className="button button--primary button--small"
                  to={bookingPathForService(service.id)}
                >
                  Choose service
                </Link>
              </article>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
