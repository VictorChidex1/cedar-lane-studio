import type { ReactNode } from 'react'

type PageHeadingProps = { eyebrow?: string; title: string; description?: string; action?: ReactNode }

export function PageHeading({ eyebrow, title, description, action }: PageHeadingProps) {
  return (
    <div className="page-heading">
      <div>
        {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
        <h1>{title}</h1>
        {description ? <p className="page-heading__description">{description}</p> : null}
      </div>
      {action ? <div className="page-heading__action">{action}</div> : null}
    </div>
  )
}
