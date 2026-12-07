import { useRef, useState, type KeyboardEvent } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Minus, Plus } from 'lucide-react'
import { faqs } from '../../data/faqs'

export function FAQAccordion() {
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const triggerRefs = useRef<Array<HTMLButtonElement | null>>([])

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let nextIndex: number | undefined

    if (event.key === 'ArrowDown') nextIndex = (index + 1) % faqs.length
    if (event.key === 'ArrowUp') nextIndex = (index - 1 + faqs.length) % faqs.length
    if (event.key === 'Home') nextIndex = 0
    if (event.key === 'End') nextIndex = faqs.length - 1

    if (nextIndex !== undefined) {
      event.preventDefault()
      triggerRefs.current[nextIndex]?.focus()
    }
  }

  return (
    <div className="faq-accordion">
      {faqs.map((faq, index) => {
        const isExpanded = expandedId === faq.id
        const previousFaq = faqs[index - 1]
        const triggerId = `faq-trigger-${faq.id}`
        const panelId = `faq-panel-${faq.id}`

        return (
          <div className="faq-accordion__item-wrap" key={faq.id}>
            {faq.category !== previousFaq?.category ? (
              <h3 className="faq-accordion__category">{faq.category}</h3>
            ) : null}
            <article className={`faq-accordion__item${isExpanded ? ' is-open' : ''}`}>
              <h4 className="faq-accordion__heading">
                <button
                  aria-controls={panelId}
                  aria-expanded={isExpanded}
                  className="faq-accordion__trigger"
                  id={triggerId}
                  onClick={() => setExpandedId(isExpanded ? null : faq.id)}
                  onKeyDown={(event) => handleKeyDown(event, index)}
                  ref={(element) => { triggerRefs.current[index] = element }}
                  type="button"
                >
                  <span>{faq.question}</span>
                  <AnimatePresence initial={false} mode="wait">
                    <motion.span
                      aria-hidden="true"
                      className="faq-accordion__icon"
                      key={isExpanded ? 'minus' : 'plus'}
                      initial={{ opacity: 0, rotate: -35 }}
                      animate={{ opacity: 1, rotate: 0 }}
                      exit={{ opacity: 0, rotate: 35 }}
                      transition={{ duration: 0.16 }}
                    >
                      {isExpanded ? <Minus size={17} strokeWidth={1.7} /> : <Plus size={17} strokeWidth={1.7} />}
                    </motion.span>
                  </AnimatePresence>
                </button>
              </h4>
              <motion.div
                animate={isExpanded ? 'open' : 'closed'}
                aria-hidden={!isExpanded}
                aria-labelledby={triggerId}
                className="faq-accordion__panel"
                id={panelId}
                initial={false}
                inert={!isExpanded}
                role="region"
                transition={{ duration: 0.24, ease: 'easeInOut' }}
                variants={{ closed: { height: 0, opacity: 0 }, open: { height: 'auto', opacity: 1 } }}
              >
                <p>{faq.answer}</p>
              </motion.div>
            </article>
          </div>
        )
      })}
    </div>
  )
}
