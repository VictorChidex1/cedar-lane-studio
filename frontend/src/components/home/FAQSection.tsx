import { MotionConfig } from 'framer-motion'
import { Link } from 'react-router'
import { FAQAccordion } from './FAQAccordion'

export function FAQSection() {
  return (
    <MotionConfig reducedMotion="user">
      <section id="faq" className="home-faq" aria-labelledby="home-faq-title">
        <div className="page-container home-faq__layout">
          <div className="home-faq__intro">
            <p className="eyebrow">GOOD TO KNOW</p>
            <h2 id="home-faq-title">A few things you might be wondering.</h2>
            <p className="home-faq__supporting">We want every visit to feel effortless. Here are some answers to help you plan your time with us.</p>
            <div className="home-faq__contact">
              <p>Still have questions?</p>
              <span>We’re happy to help.</span>
              <Link className="button button--quiet" to="/contact">Contact us <span aria-hidden="true">↗</span></Link>
            </div>
          </div>
          <FAQAccordion />
        </div>
      </section>
    </MotionConfig>
  )
}
