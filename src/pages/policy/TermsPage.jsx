import { Page } from '../../components/common/Page.jsx'
import { PageHeader } from '../../components/common/PageHeader.jsx'
import { termsOfService } from '../../data/terms.js'

// 이용약관 전문 (화면 아래 '이용약관' 링크). 가입 화면의 약관 동의 '보기'와 같은 글(data/terms.js)을 쓴다.
// 누구나 볼 수 있다. 조항 목차를 누르면 그 조항으로 내려간다.
// 목차는 주소의 #만 바꾸고 새 방문 기록을 만들지 않는다: 브라우저에 맡기면 화면 이동 기록이 이전 화면의 스크롤 위치를
// 다시 적용해 엉뚱한 곳으로 가고, 뒤로 가기도 조항마다 한 번씩 눌러야 한다. #terms-3 주소로 바로 열면 브라우저가 그 조항을 보여 준다.
const anchor = (i) => `terms-${i + 1}`

function goTo(e, id) {
  e.preventDefault()
  const section = document.getElementById(id)
  section.scrollIntoView()
  section.focus({ preventScroll: true }) // 화면 낭독기와 키보드도 그 조항부터 읽는다
  window.history.replaceState(window.history.state, '', `#${id}`)
}

export default function TermsPage() {
  return (
    <Page>
      <div className="policy-page">
        <PageHeader title="이용약관" crumb="이용약관"
          desc="FORM & ROOM을 이용할 때 필요한 조건과 서비스·회원의 권리와 의무를 정한 약관이에요. 결제와 배송은 모의로 처리돼요." />
        <nav className="policy-toc" aria-label="약관 목차">
          <ol>
            {termsOfService.map(({ title }, i) => <li key={title}><a href={`#${anchor(i)}`} onClick={(e) => goTo(e, anchor(i))}>{title}</a></li>)}
          </ol>
        </nav>
        <div className="policy-body">
          {termsOfService.map(({ title, items }, i) => (
            <section key={title} id={anchor(i)} tabIndex={-1} aria-labelledby={`${anchor(i)}-title`}>
              <h2 id={`${anchor(i)}-title`}>{title}</h2>
              <ol>{items.map((item) => <li key={item}>{item}</li>)}</ol>
            </section>
          ))}
        </div>
      </div>
    </Page>
  )
}
