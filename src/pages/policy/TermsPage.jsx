import { Page } from '../../components/common/Page.jsx'
import { PageHeader } from '../../components/common/PageHeader.jsx'
import { termsOfService } from '../../data/terms.js'

// 이용약관 전문 (화면 아래 '이용약관' 링크). 가입 화면의 약관 동의 '보기'와 같은 글(data/terms.js)을 쓴다.
// 누구나 볼 수 있다. 조항 목차를 누르면 그 조항으로 내려간다.
const anchor = (i) => `terms-${i + 1}`

export default function TermsPage() {
  return (
    <Page>
      <div className="policy-page">
        <PageHeader title="이용약관" crumb="이용약관"
          desc="FORM & ROOM을 이용할 때 필요한 조건과 서비스·회원의 권리와 의무를 정한 약관이에요. 결제와 배송은 모의로 처리돼요." />
        <nav className="policy-toc" aria-label="약관 목차">
          <ol>
            {termsOfService.map(({ title }, i) => <li key={title}><a href={`#${anchor(i)}`}>{title}</a></li>)}
          </ol>
        </nav>
        <div className="policy-body">
          {termsOfService.map(({ title, items }, i) => (
            <section key={title} id={anchor(i)} aria-labelledby={`${anchor(i)}-title`}>
              <h2 id={`${anchor(i)}-title`}>{title}</h2>
              <ol>{items.map((item) => <li key={item}>{item}</li>)}</ol>
            </section>
          ))}
        </div>
      </div>
    </Page>
  )
}
