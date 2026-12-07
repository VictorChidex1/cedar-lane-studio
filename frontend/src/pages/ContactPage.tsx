import { useState, type FormEvent } from "react";
import {
  ArrowUpRight,
  CalendarDays,
  CircleHelp,
  Mail,
  MapPin,
  Phone,
  Sparkles,
} from "lucide-react";
import { Link } from "react-router";
import { PageHeading } from "../components/ui/PageHeading";
import "../ContactPage.css";

export function ContactPage() {
  const [formMessage, setFormMessage] = useState("");
  const mapsUrl =
    "https://www.google.com/maps/search/?api=1&query=123%20Willow%20Creek%20Avenue%2C%20Suite%20204%2C%20Portland%2C%20OR%2097205%2C%20United%20States";

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormMessage(
      "Preview only: your message was not sent or saved. Secure enquiry delivery still needs to be connected.",
    );
  }

  return (
    <div className="page-content contact-page">
      <PageHeading
        eyebrow="SAY HELLO"
        title="Let’s make your next visit easier."
        description="Whether you’re choosing a service or managing a visit, start here."
      />

      <div className="contact-page__grid">
        <section
          className="contact-form-card"
          aria-labelledby="contact-form-title"
        >
          <p className="eyebrow">SEND AN ENQUIRY</p>
          <h2 id="contact-form-title">How can we help?</h2>
          <p className="contact-form-card__intro">
            Share a little about what you need and we’ll help you find the right
            next step.
          </p>

          <div className="contact-preview-note" role="note">
            This is a form preview. Messages are not sent or saved until secure
            enquiry delivery is connected.
          </div>

          <form className="contact-form" onSubmit={handleSubmit}>
            <div className="contact-form__row">
              <label>
                Your name
                <input
                  autoComplete="name"
                  name="name"
                  maxLength={100}
                  placeholder="Name"
                  required
                />
              </label>
              <label>
                Email address
                <input
                  autoComplete="email"
                  name="email"
                  type="email"
                  maxLength={254}
                  placeholder="you@example.com"
                  required
                />
              </label>
            </div>
            <label>
              What can we help with?
              <select name="topic" defaultValue="" required>
                <option disabled value="">
                  Choose a topic
                </option>
                <option value="appointment">An appointment</option>
                <option value="service">Choosing a service</option>
                <option value="general">Something else</option>
              </select>
            </label>
            <label>
              Your message
              <textarea
                name="message"
                maxLength={2000}
                placeholder="Tell us what you’d like help with…"
                rows={5}
                required
              />
            </label>
            <button
              className="button button--primary contact-form__submit"
              type="submit"
            >
              Send enquiry <ArrowUpRight aria-hidden="true" size={16} />
            </button>
            <p
              className="contact-form__status"
              aria-live="polite"
              role="status"
            >
              {formMessage}
            </p>
          </form>
        </section>

        <aside className="contact-help" aria-labelledby="contact-help-title">
          <p className="eyebrow">A GOOD PLACE TO START</p>
          <h2 id="contact-help-title">Find what you need.</h2>
          <p className="contact-help__intro">
            Choose the path that best matches your question.
          </p>

          <Link className="contact-help__link" to="/booking">
            <span className="contact-help__icon">
              <CalendarDays aria-hidden="true" size={18} />
            </span>
            <span>
              <strong>Plan a visit</strong>
              <small>Explore appointment options</small>
            </span>
            <ArrowUpRight aria-hidden="true" size={16} />
          </Link>
          <Link className="contact-help__link" to="/services">
            <span className="contact-help__icon">
              <Sparkles aria-hidden="true" size={18} />
            </span>
            <span>
              <strong>Explore services</strong>
              <small>Compare treatments and details</small>
            </span>
            <ArrowUpRight aria-hidden="true" size={16} />
          </Link>
          <Link className="contact-help__link" to="/#faq">
            <span className="contact-help__icon">
              <CircleHelp aria-hidden="true" size={18} />
            </span>
            <span>
              <strong>Read the FAQs</strong>
              <small>Answers to common questions</small>
            </span>
            <ArrowUpRight aria-hidden="true" size={16} />
          </Link>

          <div
            className="contact-direct"
            aria-labelledby="contact-direct-title"
          >
            <h3 id="contact-direct-title">Cedar Lane Studio</h3>
            <address>
              <span className="contact-direct__item">
                <MapPin aria-hidden="true" size={17} />
                <span>
                  123 Willow Creek Avenue, Suite 204
                  <br />
                  Portland, OR 97205
                  <br />
                  United States
                </span>
              </span>
              <a className="contact-direct__item" href="tel:+12025550147">
                <Phone aria-hidden="true" size={16} />
                <span>+1 (202) 555-0147</span>
              </a>
              <a
                className="contact-direct__item"
                href="mailto:hello@cedarlanestudio.com"
              >
                <Mail aria-hidden="true" size={16} />
                <span>hello@cedarlanestudio.com</span>
              </a>
            </address>
          </div>
        </aside>
      </div>

      <section className="contact-map" aria-labelledby="contact-map-title">
        <div className="contact-map__details">
          <p className="eyebrow">OUR STUDIO</p>
          <h2 id="contact-map-title">Find us in Portland.</h2>
          <address>
            123 Willow Creek Avenue, Suite 204
            <br />
            Portland, OR 97205
            <br />
            United States
          </address>
          <a
            className="contact-map__directions"
            href={mapsUrl}
            rel="noreferrer"
            target="_blank"
          >
            Open in Google Maps <ArrowUpRight aria-hidden="true" size={15} />
          </a>
        </div>
        <div className="contact-map__frame">
          <iframe
            title="Map showing Cedar Lane Studio at 123 Willow Creek Avenue, Suite 204, Portland, Oregon"
            src="https://www.google.com/maps?q=123%20Willow%20Creek%20Avenue%2C%20Suite%20204%2C%20Portland%2C%20OR%2097205%2C%20United%20States&output=embed"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      </section>
    </div>
  );
}
