import { Link } from 'react-router'

const highlights = [
  { number: '01', title: 'Choose your service', text: 'Explore the care that feels right for you.' },
  { number: '02', title: 'Find a time', text: 'See appointment options that fit your day.' },
  { number: '03', title: 'Settle in', text: 'We’ll take care of the details from there.' },
]

export function HomePage() {
  return (
    <div className="home-page">
      <section className="welcome-hero page-container">
        <div className="welcome-hero__copy">
          <p className="eyebrow"><span className="eyebrow-dot" /> Hair · Beauty · Wellbeing</p>
          <h1>A little time<br />for <em>yourself.</em></h1>
          <p className="welcome-hero__description">Thoughtful care, a welcoming space, and an easier way to book your next appointment.</p>
          <div className="welcome-hero__actions">
            <Link className="button button--primary" to="/booking">Book an appointment <span aria-hidden="true">↗</span></Link>
            <Link className="text-link" to="/services">Explore services</Link>
          </div>
          <ol className="booking-steps" aria-label="Booking is simple">
            <li><span className="booking-steps__number">01</span><span>Choose a service</span></li>
            <li><span className="booking-steps__number">02</span><span>Pick a time</span></li>
            <li><span className="booking-steps__number">03</span><span>Confirm</span></li>
          </ol>
        </div>
        <div className="welcome-art">
          <img src="/cedar-lane-hero.png" alt="A stylist gently finishing a client’s hair in a warm, plant-filled Cedar Lane studio" />
        </div>
      </section>

      <section className="home-process">
        <div className="page-container home-process__inner">
          <div className="home-process__intro">
            <p className="eyebrow">A simpler way to book</p>
            <h2>Make space for<br /><em>feeling your best.</em></h2>
            <p>From choosing a service to confirming a time, your visit starts with just a few easy steps.</p>
          </div>
          <div className="process-list">
            {highlights.map((item) => (
              <article className="process-step" key={item.number}>
                <span className="process-step__number">{item.number}</span>
                <div><h3>{item.title}</h3><p>{item.text}</p></div>
                <span className="process-step__arrow" aria-hidden="true">↗</span>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="home-cta page-container">
        <div><p className="eyebrow">Whenever you’re ready</p><h2>Your next visit<br /><em>starts here.</em></h2></div>
        <Link className="button button--light" to="/booking">Find your appointment <span aria-hidden="true">↗</span></Link>
        <span className="home-cta__sprig" aria-hidden="true">✳</span>
      </section>
    </div>
  )
}
