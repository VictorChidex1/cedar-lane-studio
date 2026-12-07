import { ArrowUpRight, Clock3 } from 'lucide-react'
import { Link } from 'react-router'
import { formatDuration, formatPrice } from '../../lib/formatters'
import type { Service } from './serviceCatalog'

type ServiceCardProps = {
  service: Service
}

export function ServiceCard({ service }: ServiceCardProps) {
  return (
    <article className="service-card">
      <Link className="service-card__image-link" to={`/services/${service.slug}`} aria-label={`View ${service.name}`}>
        <img className="service-card__image" src={service.imageUrl} alt={service.imageAlt} loading="lazy" />
        <span className="service-card__category">{service.category}</span>
      </Link>
      <div className="service-card__body">
        <div className="service-card__heading">
          <h3><Link to={`/services/${service.slug}`}>{service.name}</Link></h3>
          <span className="service-card__price">{formatPrice(service.price.amount, service.price.currencyCode)}</span>
        </div>
        <p className="service-card__description">{service.description}</p>
        <div className="service-card__footer">
          <span className="service-card__duration"><Clock3 aria-hidden="true" size={15} /> {formatDuration(service.durationMinutes)}</span>
          <Link className="service-card__link" to={`/services/${service.slug}`} aria-label={`Details for ${service.name}`}>
            Details <ArrowUpRight aria-hidden="true" size={15} />
          </Link>
        </div>
      </div>
    </article>
  )
}
