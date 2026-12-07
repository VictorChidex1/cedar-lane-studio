import { MotionConfig } from 'framer-motion'
import { TestimonialCard } from './TestimonialCard'
import { testimonials } from './testimonials'

export function TestimonialsSection() {
  return (
    <MotionConfig reducedMotion="user">
      <section className="home-testimonials" aria-labelledby="home-testimonials-title">
        <div className="page-container">
          <header className="home-testimonials__header">
            <p className="eyebrow">KIND WORDS</p>
            <h2 id="home-testimonials-title">A little love from our clients.</h2>
            <p>Every visit is an opportunity to slow down, feel good and leave feeling your best.</p>
            <span className="home-testimonials__notice">Fictional demonstration testimonials for this prototype.</span>
          </header>
          <div className="testimonial-grid">
            {testimonials.map((testimonial, index) => (
              <TestimonialCard index={index} key={testimonial.id} testimonial={testimonial} />
            ))}
          </div>
        </div>
      </section>
    </MotionConfig>
  )
}
