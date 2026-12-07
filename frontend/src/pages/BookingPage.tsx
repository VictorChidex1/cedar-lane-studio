import { Clock3 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router";
import { PageHeading } from "../components/ui/PageHeading";
import { EmptyState, ErrorState, LoadingState } from "../components/ui/StatusPanel";
import type { AvailabilityResult } from "../features/booking/types";
import { useAuthUser } from "../hooks/useAuthUser";
import { useServices, useStaff } from "../hooks/useCatalog";
import { BookingApiError, createBooking, fetchAvailability } from "../lib/bookingApi";
import {
  formatDateKey,
  formatDuration,
  formatPrice,
  formatTime,
} from "../lib/formatters";

const bookingSteps = ["Service", "Team", "Time"] as const;

function hourInZone(iso: string, timeZone?: string) {
  const value = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    hourCycle: "h23",
    ...(timeZone ? { timeZone } : {}),
  }).format(new Date(iso));
  return Number(value);
}

function periodOf(iso: string, timeZone?: string) {
  const hour = hourInZone(iso, timeZone);
  if (hour < 12) return "Morning";
  if (hour < 17) return "Afternoon";
  return "Evening";
}

function appointmentLabel(iso: string, timeZone?: string) {
  const date = new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    ...(timeZone ? { timeZone } : {}),
  }).format(new Date(iso));
  return `${date}, ${formatTime(iso, timeZone)}`;
}

export function BookingPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuthUser();
  const {
    state: servicesState,
    services,
    error: servicesError,
    reload: reloadServices,
  } = useServices();
  const {
    state: staffState,
    staff,
    error: staffError,
    reload: reloadStaff,
  } = useStaff();

  const activeServices = services;
  const isEligibleForService = (
    member: (typeof staff)[number],
    serviceId: string,
  ) => member.serviceIds.includes(serviceId);

  const requestedServiceId = searchParams.get("serviceId");
  const requestedStaffId = searchParams.get("staffId");
  const requestedStartAt = searchParams.get("startAt");

  const requestedStaff = staff.find(
    (member) => member.id === requestedStaffId && member.active && member.bookable,
  );
  const selectedService = activeServices.find(
    (service) => service.id === requestedServiceId,
  );

  // A stated team member only counts for this service if they can perform it.
  const staffMismatch = Boolean(
    requestedStaff &&
      selectedService &&
      !isEligibleForService(requestedStaff, selectedService.id),
  );
  const selectedStaff = staffMismatch ? undefined : requestedStaff;
  const eligibleStaff = selectedService
    ? staff.filter(
        (member) =>
          member.active &&
          member.bookable &&
          isEligibleForService(member, selectedService.id),
      )
    : [];

  const visibleServices = selectedStaff
    ? activeServices.filter((service) =>
        isEligibleForService(selectedStaff, service.id),
      )
    : activeServices;

  const [availability, setAvailability] = useState<AvailabilityResult | null>(null);
  const [availabilityState, setAvailabilityState] = useState<
    "idle" | "loading" | "ready" | "error"
  >("idle");
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [bookingError, setBookingError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [reloadToken, setReloadToken] = useState(0);

  const [requestId] = useState(() => crypto.randomUUID());

  const serviceId = selectedService?.id;
  const staffId = selectedStaff?.id;

  useEffect(() => {
    if (!serviceId || !staffId) {
      setAvailability(null);
      setAvailabilityState("idle");
      return;
    }

    let active = true;
    setAvailabilityState("loading");
    fetchAvailability({ serviceId, staffId })
      .then((result) => {
        if (!active) return;
        setAvailability(result);
        setAvailabilityState("ready");
      })
      .catch(() => {
        if (active) setAvailabilityState("error");
      });

    return () => {
      active = false;
    };
  }, [serviceId, staffId, reloadToken]);

  const timeZone = availability?.timeZone;
  const days = useMemo(() => availability?.days ?? [], [availability]);
  const activeDate =
    selectedDate && days.some((day) => day.date === selectedDate)
      ? selectedDate
      : days.find((day) => day.slots.length > 0)?.date;
  const activeDay = days.find((day) => day.date === activeDate);

  const chosenSlot = useMemo(() => {
    if (!requestedStartAt) return undefined;
    return days.flatMap((day) => day.slots).find((slot) => slot.startAt === requestedStartAt);
  }, [requestedStartAt, days]);

  const slotExpired =
    Boolean(requestedStartAt) &&
    availabilityState === "ready" &&
    !chosenSlot &&
    Boolean(selectedService && selectedStaff);

  const currentStep = !selectedService ? 1 : !selectedStaff ? 2 : 3;

  const loginPath = `/login?${new URLSearchParams({
    next: `${location.pathname}${location.search}`,
  }).toString()}`;

  const bookingPathForService = (id: string) => {
    const params = new URLSearchParams({ serviceId: id });
    if (selectedStaff && isEligibleForService(selectedStaff, id)) {
      params.set("staffId", selectedStaff.id);
    }
    return `/booking?${params.toString()}`;
  };

  const bookingPathForStaff = (id: string, serviceToUse: string) =>
    `/booking?${new URLSearchParams({ serviceId: serviceToUse, staffId: id }).toString()}`;

  const timeStepPath = (extra?: Record<string, string>) => {
    const params = new URLSearchParams();
    if (selectedService) params.set("serviceId", selectedService.id);
    if (selectedStaff) params.set("staffId", selectedStaff.id);
    for (const [key, value] of Object.entries(extra ?? {})) params.set(key, value);
    return `/booking?${params.toString()}`;
  };

  const slotsByPeriod = useMemo(() => {
    const groups: Array<{ label: string; slots: NonNullable<typeof activeDay>["slots"] }> = [
      { label: "Morning", slots: [] },
      { label: "Afternoon", slots: [] },
      { label: "Evening", slots: [] },
    ];
    for (const slot of activeDay?.slots ?? []) {
      const group = groups.find((entry) => entry.label === periodOf(slot.startAt, timeZone));
      group?.slots.push(slot);
    }
    return groups.filter((group) => group.slots.length > 0);
  }, [activeDay, timeZone]);

  if (servicesState === "loading" || staffState === "loading") {
    return (
      <div className="page-content booking-page">
        <PageHeading
          eyebrow="YOUR NEXT VISIT"
          title="Book an appointment"
          description="Loading the studio catalogue."
        />
        <LoadingState label="Loading services and team…" />
      </div>
    );
  }

  if (servicesState === "error" || staffState === "error") {
    return (
      <div className="page-content booking-page">
        <PageHeading
          eyebrow="YOUR NEXT VISIT"
          title="Book an appointment"
          description="The studio catalogue could not be loaded."
        />
        <ErrorState
          message={servicesError || staffError}
          onRetry={() => {
            reloadServices();
            reloadStaff();
          }}
          title="Booking unavailable"
        />
      </div>
    );
  }

  async function handleConfirm() {
    if (!chosenSlot || !selectedService || !selectedStaff) return;

    if (!user) {
      navigate(loginPath);
      return;
    }

    setSubmitting(true);
    setBookingError("");
    try {
      const appointment = await createBooking({
        serviceId: selectedService.id,
        staffId: selectedStaff.id,
        startAt: chosenSlot.startAt,
        requestId,
      });
      navigate(`/booking/confirmation/${appointment.id}`, {
        replace: true,
        state: { appointment },
      });
    } catch (error) {
      if (error instanceof BookingApiError) {
        if (error.code === "unauthenticated") {
          navigate(loginPath);
          return;
        }
        if (error.code === "aborted" || error.code === "failed-precondition") {
          setBookingError("That time is no longer available. Please choose another slot.");
          setReloadToken((token) => token + 1);
          navigate(timeStepPath(), { replace: true });
          return;
        }
        setBookingError(error.message);
        return;
      }
      setBookingError("We could not complete that booking. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="page-content booking-page">
      <PageHeading
        eyebrow="YOUR NEXT VISIT"
        title="Book an appointment"
        description={
          chosenSlot && selectedService && selectedStaff
            ? `${selectedService.name} with ${selectedStaff.name}, ${appointmentLabel(chosenSlot.startAt, timeZone)}.`
            : selectedService
              ? selectedStaff
                ? `${selectedService.name} with ${selectedStaff.name} — choose a date and time.`
                : `${selectedService.name} — choose the team member you would like to see.`
              : selectedStaff
                ? `Choose a service to explore appointments with ${selectedStaff.name}.`
                : "Start by choosing the service you have in mind."
        }
      />

      <ol className="booking-progress" aria-label="Booking progress">
        {bookingSteps.map((label, index) => {
          const step = index + 1;
          const state =
            step < currentStep
              ? "complete"
              : step === currentStep
                ? "current"
                : "upcoming";
          return (
            <li
              aria-current={state === "current" ? "step" : undefined}
              className="booking-progress__step"
              data-state={state}
              key={label}
            >
              <span className="booking-progress__number" aria-hidden="true">
                {step}
              </span>
              {label}
            </li>
          );
        })}
      </ol>

      {requestedStaffId && !requestedStaff ? (
        <p className="booking-notice" role="status">
          That team member isn’t currently available to book.
        </p>
      ) : null}
      {staffMismatch && requestedStaff ? (
        <p className="booking-notice" role="status">
          {requestedStaff.name} doesn’t offer {selectedService?.name}. Choose
          another team member below.
        </p>
      ) : null}
      {requestedServiceId && !selectedService ? (
        <p className="booking-notice" role="status">
          That service isn’t currently available. Choose an active service
          below.
        </p>
      ) : null}
      {slotExpired ? (
        <p className="booking-notice" role="status">
          That time is no longer available. Choose another slot below.
        </p>
      ) : null}

      {selectedService && selectedStaff && chosenSlot ? (
        <section
          className="booking-selection surface-card"
          aria-labelledby="selected-service-title"
        >
          <img src={selectedService.imageUrl} alt={selectedService.imageAlt} />
          <div className="booking-selection__content">
            <p className="eyebrow">
              READY TO CONFIRM · {selectedService.category.toUpperCase()}
            </p>
            <h2 id="selected-service-title">{selectedService.name}</h2>
            <p className="booking-selected-staff">
              With {selectedStaff.name} · {selectedStaff.role}
            </p>
            <div className="booking-selection__facts">
              <span>
                <Clock3 aria-hidden="true" size={16} />{" "}
                {appointmentLabel(chosenSlot.startAt, timeZone)} · {formatDuration(selectedService.durationMinutes)}
              </span>
              <strong>
                {formatPrice(
                  selectedService.price.amount,
                  selectedService.price.currencyCode,
                )}
              </strong>
            </div>
            {!user ? (
              <p className="booking-notice">
                <Link className="text-link" to={loginPath}>
                  Sign in
                </Link>{" "}
                to confirm this appointment.
              </p>
            ) : null}
            {bookingError ? (
              <p className="auth-message auth-message--error" role="alert">
                {bookingError}
              </p>
            ) : null}
            <div className="booking-selection__actions">
              <button
                className="button button--primary"
                disabled={submitting}
                onClick={handleConfirm}
                type="button"
              >
                {submitting ? "Confirming…" : user ? "Confirm booking" : "Sign in to confirm"}
              </button>
              <Link className="text-link" to={timeStepPath()}>
                Change time
              </Link>
              <Link className="text-link" to={`/booking?staffId=${selectedStaff.id}`}>
                Change service
              </Link>
            </div>
          </div>
        </section>
      ) : null}

      {selectedService && selectedStaff && !chosenSlot ? (
        <section aria-labelledby="booking-time-title">
          <div className="booking-summary surface-card">
            <div className="booking-summary__service">
              <p className="eyebrow">SELECTED SERVICE</p>
              <h2>{selectedService.name}</h2>
              <p className="booking-summary__staff">
                With {selectedStaff.name} · {formatDuration(selectedService.durationMinutes)} ·{" "}
                {formatPrice(
                  selectedService.price.amount,
                  selectedService.price.currencyCode,
                )}
              </p>
            </div>
            <Link className="text-link" to={timeStepPath({ staffId: selectedStaff.id })}>
              Change team member
            </Link>
          </div>

          <div className="booking-step-heading">
            <p className="eyebrow">AVAILABILITY</p>
            <h2 id="booking-time-title">Choose a date and time</h2>
            <p>
              Times are shown in studio time
              {availability ? ` (${availability.timeZone.split("/").pop()?.replace("_", " ")})` : ""}.
              Availability is provisional until the booking is confirmed.
            </p>
          </div>

          {availabilityState === "loading" ? (
            <LoadingState label="Checking availability…" compact />
          ) : null}

          {availabilityState === "error" ? (
            <ErrorState
              message="We couldn’t load available times."
              onRetry={() => setReloadToken((token) => token + 1)}
              title="Availability unavailable"
            />
          ) : null}

          {availabilityState === "ready" && days.every((day) => day.slots.length === 0) ? (
            <EmptyState
              description="There are no open times for this service and team member in the next two weeks. Try another team member."
              title="No times available yet"
            />
          ) : null}

          {availabilityState === "ready" && days.some((day) => day.slots.length > 0) ? (
            <>
              <div className="booking-dates" role="group" aria-label="Choose a date">
                {days.map((day) => {
                  const disabled = day.slots.length === 0;
                  return (
                    <button
                      aria-pressed={day.date === activeDate}
                      className="booking-date"
                      data-disabled={disabled}
                      disabled={disabled}
                      key={day.date}
                      onClick={() => setSelectedDate(day.date)}
                      type="button"
                    >
                      <span className="booking-date__weekday">
                        {formatDateKey(day.date, { weekday: "short" })}
                      </span>
                      <span className="booking-date__day">
                        {formatDateKey(day.date, { day: "numeric" })}
                      </span>
                      <span className="booking-date__month">
                        {formatDateKey(day.date, { month: "short" })}
                      </span>
                    </button>
                  );
                })}
              </div>

              {slotsByPeriod.map((group) => (
                <div className="booking-slot-group" key={group.label}>
                  <h3>{group.label}</h3>
                  <div className="booking-slot-grid">
                    {group.slots.map((slot) => (
                      <button
                        className="booking-slot"
                        key={slot.startAt}
                        onClick={() => navigate(timeStepPath({ startAt: slot.startAt }))}
                        type="button"
                      >
                        {formatTime(slot.startAt, timeZone)}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </>
          ) : null}
        </section>
      ) : null}

      {selectedService && !selectedStaff ? (
        <section aria-labelledby="booking-team-title">
          <div className="booking-summary surface-card">
            <div className="booking-summary__service">
              <p className="eyebrow">
                SELECTED SERVICE · {selectedService.category.toUpperCase()}
              </p>
              <h2>{selectedService.name}</h2>
            </div>
            <div className="booking-summary__facts">
              <span>
                <Clock3 aria-hidden="true" size={15} />{" "}
                {formatDuration(selectedService.durationMinutes)}
              </span>
              <strong>
                {formatPrice(
                  selectedService.price.amount,
                  selectedService.price.currencyCode,
                )}
              </strong>
            </div>
            <Link className="text-link" to="/booking">
              Change service
            </Link>
          </div>

          <div className="booking-step-heading">
            <p className="eyebrow">THE TEAM</p>
            <h2 id="booking-team-title">Who would you like to see?</h2>
            <p>
              These team members are listed for {selectedService.name}. Your
              final appointment is confirmed by the booking backend.
            </p>
          </div>

          {eligibleStaff.length > 0 ? (
            <div className="booking-staff-grid">
              {eligibleStaff.map((member) => (
                <article className="booking-staff-card surface-card" key={member.id}>
                  <img
                    alt={`Portrait of ${member.name}`}
                    loading="lazy"
                    src={member.imageUrl}
                  />
                  <div className="booking-staff-card__body">
                    <p className="booking-staff-card__role">{member.role}</p>
                    <h3>{member.name}</h3>
                    <p>{member.specialties.join(" · ")}</p>
                  </div>
                  <Link
                    className="button button--primary button--small"
                    to={bookingPathForStaff(member.id, selectedService.id)}
                  >
                    Choose {member.name.split(" ")[0]}
                  </Link>
                </article>
              ))}
            </div>
          ) : (
            <p className="booking-notice" role="status">
              No team member is currently listed for this service. Choose
              another service instead.
            </p>
          )}
        </section>
      ) : null}

      {!selectedService ? (
        <>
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

          {visibleServices.length > 0 ? (
            <div className="service-grid service-grid--booking">
              {visibleServices.map((service) => (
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
          ) : (
            <p className="booking-notice" role="status">
              {selectedStaff
                ? `${selectedStaff.name} has no services listed right now. Choose another team member.`
                : "No services are available to book right now."}
            </p>
          )}
        </>
      ) : null}
    </div>
  );
}
