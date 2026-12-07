import { Link } from "react-router";
import { PageHeading } from "../components/ui/PageHeading";

export function AboutPage() {
  return (
    <div className="about-page">
      <div className="page-content">
        <PageHeading
          eyebrow="ABOUT CEDAR LANE STUDIO"
          title="The experience starts with good service."
          description="A welcoming place for thoughtful hair, beauty and wellbeing care."
        />
        <section
          className="about-page__story surface-card"
          aria-label="About Cedar Lane Studio"
        >
          <div className="about-page__image-wrap">
            <img
              src="/about-cedar-lane-studio.webp"
              alt="Illustrative, warm studio interior with salon chairs, greenery and treatment spaces"
            />
          </div>
          <div className="about-page__copy">
            <p className="eyebrow">CARE, MADE SIMPLE</p>
            <h2>A little more about the Cedar Lane experience.</h2>
            <p>
              Cedar Lane Studio brings hair, beauty and wellbeing services
              together in a welcoming space.
            </p>
            <p>
              We believe booking care should feel simple: explore services,
              review the details, and manage your appointment online. Expect
              thoughtful attention and a calm, comfortable experience.
            </p>
            <Link className="button button--primary" to="/services">
              Explore services <span aria-hidden="true">↗</span>
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
