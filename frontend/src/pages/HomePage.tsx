import { Link } from "react-router";
import { CalendarDays, ClipboardCheck, Sparkles } from "lucide-react";
import { ServiceCard } from "../features/services/ServiceCard";
import { TeamSection } from "../features/team/TeamSection";
import { TestimonialsSection } from "../features/testimonials/TestimonialsSection";
import { FAQSection } from "../components/home/FAQSection";
import { useServices } from "../hooks/useCatalog";

const bookingSteps = [
  {
    number: "01",
    title: "Choose a service",
    text: "Find the care that suits you and review its price and duration.",
    Icon: Sparkles,
  },
  {
    number: "02",
    title: "Select a time",
    text: "Pick an available appointment time that fits your day.",
    Icon: CalendarDays,
  },
  {
    number: "03",
    title: "Confirm your appointment",
    text: "Check your booking details, then confirm your visit.",
    Icon: ClipboardCheck,
  },
];

export function HomePage() {
  const { services } = useServices();
  const featured = services.filter((service) => service.featured);
  return (
    <div className="home-page">
      <section className="welcome-hero page-container">
        <div className="welcome-hero__copy">
          <p className="eyebrow">
            <span className="eyebrow-dot" /> Hair · Beauty · Wellbeing
          </p>
          <h1>
            A little time
            <br />
            for <em>yourself.</em>
          </h1>
          <p className="welcome-hero__description">
            Thoughtful care, a welcoming space, and an easier way to book your
            next appointment.
          </p>
          <div className="welcome-hero__actions">
            <Link className="button button--primary" to="/booking">
              Book an appointment <span aria-hidden="true">↗</span>
            </Link>
            <Link className="text-link" to="/services">
              Explore services
            </Link>
          </div>
          <ol className="booking-steps" aria-label="Booking is simple">
            <li>
              <span className="booking-steps__number">01</span>
              <span>Choose a service</span>
            </li>
            <li>
              <span className="booking-steps__number">02</span>
              <span>Pick a time</span>
            </li>
            <li>
              <span className="booking-steps__number">03</span>
              <span>Confirm</span>
            </li>
          </ol>
        </div>
        <div className="welcome-art">
          <img
            src="/cedar-lane-hero.png"
            alt="A stylist gently finishing a client’s hair in a warm, plant-filled Cedar Lane studio"
          />
        </div>
      </section>

      <section
        className="home-services page-container"
        aria-labelledby="home-services-title"
      >
        <div className="home-services__header">
          <div>
            <p className="eyebrow">A LITTLE CARE, YOUR WAY</p>
            <h2 id="home-services-title">
              Find your kind
              <br />
              <em>of reset.</em>
            </h2>
          </div>
          <p className="home-services__intro">
            Explore thoughtful services across hair, beauty and wellbeing, all
            in one welcoming space.
          </p>
        </div>
        <div className="service-grid service-grid--featured">
          {featured.map((service) => (
            <ServiceCard key={service.id} service={service} />
          ))}
        </div>
        <div className="home-services__footer">
          <span>Three ways to make a little time for yourself.</span>
          <Link className="home-services__all-link" to="/services">
            Explore all services <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </section>

      <section className="home-process" aria-labelledby="booking-steps-title">
        <div className="page-container home-process__inner">
          <div className="home-process__header">
            <div className="home-process__intro">
              <p className="eyebrow">YOUR VISIT, MADE SIMPLE</p>
              <h2 id="booking-steps-title">
                Booking, <em>made simple.</em>
              </h2>
            </div>
            <p>
              Choose your service, find a time that works, and confirm your
              visit in a few easy steps.
            </p>
          </div>
          <ol className="booking-flow">
            {bookingSteps.map(({ number, title, text, Icon }) => (
              <li className="booking-step" key={number}>
                <span className="booking-step__icon">
                  <Icon aria-hidden="true" size={19} strokeWidth={1.7} />
                </span>
                <span className="booking-step__number">STEP {number}</span>
                <h3>{title}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ol>
          <div className="home-process__footer">
            <span>Your next visit starts here.</span>
            <Link className="button button--primary" to="/booking">
              Book an appointment <span aria-hidden="true">↗</span>
            </Link>
          </div>
        </div>
      </section>

      <section
        className="home-about page-container"
        aria-labelledby="home-about-title"
      >
        <div className="home-about__image-wrap">
          <img
            src="/about-cedar-lane-studio.webp"
            alt="Illustrative, warm studio interior with salon chairs, greenery and treatment spaces"
            loading="lazy"
          />
          <span className="home-about__image-note">
            A little room to breathe
          </span>
        </div>
        <div className="home-about__copy">
          <p className="eyebrow">ABOUT CEDAR LANE STUDIO</p>
          <h2 id="home-about-title">
            The experience starts with <em>good service.</em>
          </h2>
          <p>
            Cedar Lane Studio brings hair, beauty and wellbeing services
            together in a welcoming space.
          </p>
          <p>
            We believe booking care should feel simple: explore services, review
            the details, and manage your appointment online. Expect thoughtful
            attention and a calm, comfortable experience.
          </p>
          <Link className="about-story-link" to="/about">
            Discover our story <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </section>

      <TeamSection />

      <TestimonialsSection />

      <FAQSection />

      <section className="home-cta page-container">
        <div>
          <p className="eyebrow">Whenever you’re ready</p>
          <h2>
            Your next visit
            <br />
            <em>starts here.</em>
          </h2>
        </div>
        <Link className="button button--light" to="/booking">
          Find your appointment <span aria-hidden="true">↗</span>
        </Link>
        <span className="home-cta__sprig" aria-hidden="true">
          ✳
        </span>
      </section>
    </div>
  );
}
