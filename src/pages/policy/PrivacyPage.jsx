import { PolicyDocument } from '../../components/policy/PolicyDocument.jsx'
import { privacyPolicy } from '../../data/privacy.js'

// 개인정보처리방침 전문 (/privacy, 화면 아래 '개인정보처리방침' 링크, 가입 화면의 개인정보 동의). 누구나 볼 수 있다.
export default function PrivacyPage() {
  return (
    <PolicyDocument eyebrow="Privacy" title="개인정보처리방침" prefix="privacy" articles={privacyPolicy}
      desc="FORM & ROOM이 어떤 개인정보를 왜 받고, 얼마나 보관하며, 어떻게 지키는지 알려 드려요." />
  )
}
