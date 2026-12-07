import { Star } from 'lucide-react'
import { motion } from 'framer-motion'
import type { Testimonial } from './testimonials'

type TestimonialCardProps = {
  testimonial: Testimonial
  index: number
}

export function TestimonialCard({ testimonial, index }: TestimonialCardProps) {
  return (
    <motion.article
      className="testimonial-card"
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.18 }}
      transition={{ duration: 0.4, delay: index * 0.06 }}
      whileHover={{ y: -4 }}
    >
      <span className="testimonial-card__quote-mark" aria-hidden="true">“</span>
      <div className="testimonial-card__meta">
        <div className="testimonial-card__rating" role="img" aria-label={`${testimonial.rating} out of 5 stars`}>
          {Array.from({ length: testimonial.rating }, (_, starIndex) => (
            <Star aria-hidden="true" fill="currentColor" key={starIndex} size={14} strokeWidth={1.4} />
          ))}
        </div>
        {testimonial.isDemo ? <span className="testimonial-card__demo-label">Fictional demo</span> : null}
      </div>
      <blockquote className="testimonial-card__quote">
        <p>{testimonial.review}</p>
      </blockquote>
      <footer className="testimonial-card__author">
        <img src={testimonial.imageUrl} alt={`Portrait of ${testimonial.name}`} loading="lazy" />
        <div>
          <cite>{testimonial.name}</cite>
          <span>{testimonial.service}</span>
        </div>
      </footer>
    </motion.article>
  )
}
