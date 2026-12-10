export function Empty({ title, desc, children }) {
  return (
    <div className="empty">
      <h2>{title}</h2>
      {desc && <p className="muted">{desc}</p>}
      {children}
    </div>
  )
}
