import { PolicyDocument } from '../../components/policy/PolicyDocument.jsx'
import { termsOfService } from '../../data/terms.js'

// 이용약관 전문 (/terms, 화면 아래 '이용약관' 링크). 가입 화면의 약관 동의 '보기'와 같은 글(data/terms.js)을 쓴다. 누구나 볼 수 있다.
export default function TermsPage() {
  return (
    <PolicyDocument eyebrow="Terms" title="이용약관" prefix="terms" articles={termsOfService}
      desc="FORM & ROOM을 이용할 때 필요한 조건과 서비스·회원의 권리와 의무를 정한 약관이에요. 결제와 배송은 모의로 처리돼요." />
  )
}
