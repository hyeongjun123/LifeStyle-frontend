import { Link } from 'react-router-dom'

/**
 * 페이지 번호. 주소가 바뀌는 목록은 linkTo(번호 → 주소)를, 화면 안에서만 바뀌는 목록은 onSelect(번호)를 준다.
 */
export function Pager({ page, totalPages, label = '페이지', linkTo, onSelect }) {
  if (totalPages <= 1) return null
  const first = Math.max(1, Math.min(page - 2, totalPages - 4))
  const pages = Array.from({ length: Math.min(5, totalPages) }, (_, i) => first + i)
  const go = (n, name, text) => {
    const props = { 'aria-label': name, 'aria-current': n === page ? 'page' : undefined }
    return linkTo
      ? <Link key={name} to={linkTo(n)} {...props} onClick={() => window.scrollTo(0, 0)}>{text}</Link>
      : <button key={name} type="button" {...props} onClick={() => onSelect(n)}>{text}</button>
  }
  return (
    <nav className="pager" aria-label={label}>
      {page > 1 && go(page - 1, '이전 페이지', '←')}
      {pages.map((n) => go(n, `${n}페이지`, n))}
      {page < totalPages && go(page + 1, '다음 페이지', '→')}
    </nav>
  )
}
