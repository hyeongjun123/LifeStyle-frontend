import { Link } from 'react-router-dom'
import { usePageTitle } from '../../hooks/usePageTitle.js'

export function PageHeader({ title, desc, crumb }) {
  usePageTitle(title)
  return (
    <div className="headline">
      {crumb && <div className="crumb"><Link to="/">홈</Link> / {crumb}</div>}
      <h1>{title}</h1>
      {desc && <p>{desc}</p>}
    </div>
  )
}
