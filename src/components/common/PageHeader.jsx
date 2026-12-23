import { usePageTitle } from '../../hooks/usePageTitle.js'

/** 화면 맨 위 제목. 목록·장바구니 화면과 같은 모양과 위치다(바깥은 .cart-page). eyebrow: 제목 위 영어 소제목 */
export function PageHeader({ title, desc, eyebrow }) {
  usePageTitle(title)
  return (
    <header className="cart-head">
      <p className="eyebrow">{eyebrow}</p>
      <h1>{title}</h1>
      {desc && <p className="muted">{desc}</p>}
    </header>
  )
}
