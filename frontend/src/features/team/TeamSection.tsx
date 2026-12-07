import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router'
import { useStaff } from '../../hooks/useCatalog'

export function TeamSection() {
  const { staff } = useStaff()

  return (
    <section className="home-team" aria-labelledby="home-team-title">
      <div className="page-container">
        <div className="home-team__header">
          <div>
            <p className="eyebrow">MEET THE TEAM</p>
            <h2 id="home-team-title">Meet the people<br /><em>behind the service.</em></h2>
          </div>
          <p>Thoughtful care starts with the people who make each visit feel personal.</p>
        </div>
        <div className="team-grid">
          {staff.map((member) => (
            <article className="team-card" key={member.id}>
              <div className="team-card__portrait">
                <img src={member.imageUrl} alt={`Portrait of ${member.name}`} loading="lazy" />
              </div>
              <div className="team-card__body">
                <p className="team-card__role">{member.role}</p>
                <h3>{member.name}</h3>
                <p className="team-card__bio">{member.bio}</p>
                <div className="team-card__specialties">
                  <span>Specialties</span>
                  <p>{member.specialties.join(' · ')}</p>
                </div>
                <Link className="team-card__cta" to={`/booking?staffId=${member.id}`} aria-label={`Explore appointments with ${member.name}`}>
                  Explore appointments <ArrowUpRight aria-hidden="true" size={15} />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
