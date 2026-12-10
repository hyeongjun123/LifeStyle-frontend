import { Link } from 'react-router-dom'

export function Pager({ page, totalPages, linkTo }) {
  if (totalPages <= 1) return null
  const first = Math.max(1, Math.min(page - 2, totalPages - 4))
  const pages = Array.from({ length: Math.min(5, totalPages) }, (_, i) => first + i)
  const go = (n, label, text) => (
    <Link key={label} to={linkTo(n)} aria-label={label} aria-current={n === page ? 'page' : undefined} onClick={() => window.scrollTo(0, 0)}>{text}</Link>
  )
  return (
    <nav className="pager" aria-label="페이지">
      {page > 1 && go(page - 1, '이전 페이지', '←')}
      {pages.map((n) => go(n, `${n}페이지`, n))}
      {page < totalPages && go(page + 1, '다음 페이지', '→')}
    </nav>
  )
}
