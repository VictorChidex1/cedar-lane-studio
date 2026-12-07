import { useLocation, useParams } from 'react-router'
import { EmptyState } from '../ui/StatusPanel'
import { PageHeading } from '../ui/PageHeading'

type PlaceholderPageProps = { title: string; description: string; eyebrow?: string; empty?: boolean }

export function PlaceholderPage({ title, description, eyebrow, empty = false }: PlaceholderPageProps) {
  const location = useLocation()
  const params = useParams()
  const detail = params.serviceId ?? params.appointmentId ?? params.staffId

  return (
    <div className="page-content">
      <PageHeading eyebrow={eyebrow} title={title} description={description} />
      {empty ? (
        <EmptyState title="Nothing here yet" description="When you have something to see, it will appear here." />
      ) : (
        <section className="surface-card shell-note">
          <span className="shell-note__mark" aria-hidden="true">✳</span>
          <div>
            <p className="eyebrow">Cedar Lane Studio</p>
            <h2>Your Cedar Lane details will appear here.</h2>
            <p>This page is ready to bring together the services, visits, and studio information you need.</p>
            {detail ? <p className="route-hint">Selected record: <code>{detail}</code></p> : null}
            {location.pathname.startsWith('/admin') ? <p className="route-hint">This workspace is available to Cedar Lane administrator accounts.</p> : null}
          </div>
        </section>
      )}
    </div>
  )
}
