import { Link } from 'react-router-dom'

export function Button({ variant = '', className = '', ...props }) {
  return <button className={`btn ${variant} ${className}`.trim()} {...props} />
}

export function LinkButton({ to, variant = 'secondary', children, ...props }) {
  return <Link className={`btn ${variant}`.trim()} to={to} {...props}>{children}</Link>
}
