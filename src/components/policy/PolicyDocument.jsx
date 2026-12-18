import { useEffect } from 'react'
import { Page } from '../common/Page.jsx'
import { PageHeader } from '../common/PageHeader.jsx'

// 이용약관·개인정보처리방침 같은 정책 문서 화면. 맨 위 목차를 누르면 그 조항으로 내려간다.
// 목차는 주소의 #만 바꾸고 새 방문 기록을 만들지 않는다: 뒤로 가기 한 번이면 들어오기 전 화면으로 돌아간다.
// #prefix-3 주소로 바로 열면 그 조항을 보여 준다. 브라우저는 화면이 그려지기 전에 조항을 찾아서 놓치므로 그린 뒤에 직접 내려간다.
// articles: [{ title, items: ['…'] }]
export function PolicyDocument({ title, desc, articles, prefix }) {
  const anchor = (i) => `${prefix}-${i + 1}`
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1))
    if (id.startsWith(`${prefix}-`)) document.getElementById(id)?.scrollIntoView()
  }, [prefix])
  const goTo = (e, id) => {
    e.preventDefault()
    const section = document.getElementById(id)
    section.scrollIntoView()
    section.focus({ preventScroll: true }) // 화면 낭독기와 키보드도 그 조항부터 읽는다
    window.history.replaceState(window.history.state, '', `#${id}`)
  }

  return (
    <Page>
      <div className="policy-page">
        <PageHeader title={title} crumb={title} desc={desc} />
        <nav className="policy-toc" aria-label={`${title} 목차`}>
          <ol>
            {articles.map((a, i) => <li key={a.title}><a href={`#${anchor(i)}`} onClick={(e) => goTo(e, anchor(i))}>{a.title}</a></li>)}
          </ol>
        </nav>
        <div className="policy-body">
          {articles.map((a, i) => (
            <section key={a.title} id={anchor(i)} tabIndex={-1} aria-labelledby={`${anchor(i)}-title`}>
              <h2 id={`${anchor(i)}-title`}>{a.title}</h2>
              <ol>{a.items.map((item) => <li key={item}>{item}</li>)}</ol>
            </section>
          ))}
        </div>
      </div>
    </Page>
  )
}
