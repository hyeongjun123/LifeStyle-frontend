import { usePageTitle } from '../../hooks/usePageTitle.js'

// 마이페이지 하위 화면 제목 (영문 소제목 + 명조 제목 + 설명). 탭 제목도 함께 바꾼다.
export function MyHead({ eyebrow, title, tabTitle = title, desc, children }) {
  usePageTitle(tabTitle)
  return (
    <header className="my-sub-head">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        {desc && <p className="muted">{desc}</p>}
      </div>
      {children}
    </header>
  )
}
