// 마이페이지 하위 화면 제목 (영문 소제목 + 명조 제목 + 설명)
export default function MyHead({ eyebrow, title, desc, children }) {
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
