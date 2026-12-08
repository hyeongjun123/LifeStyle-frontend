import { Link } from 'react-router-dom'

export const Page = ({ children }) => <div className="page">{children}</div>

export function Button({ variant = '', className = '', ...props }) {
  return <button className={`btn ${variant} ${className}`.trim()} {...props} />
}

export function LinkButton({ to, variant = 'secondary', children, ...props }) {
  return <Link className={`btn ${variant}`.trim()} to={to} {...props}>{children}</Link>
}

export function PageHeader({ title, desc, crumb }) {
  return (
    <div className="headline">
      {crumb && <div className="crumb"><Link to="/">홈</Link> / {crumb}</div>}
      <h1>{title}</h1>
      {desc && <p>{desc}</p>}
    </div>
  )
}

export function Empty({ title, desc, children }) {
  return (
    <div className="empty">
      <h2>{title}</h2>
      {desc && <p className="muted">{desc}</p>}
      {children}
    </div>
  )
}
