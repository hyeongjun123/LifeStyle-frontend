import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { FormField } from '../../components/common/FormField.jsx'
import { MyHead } from '../../components/common/MyHead.jsx'
import { sampleProfile } from '../../data/sampleMyPage.js'
import { validateProfile } from '../../utils/profileRules.js'

// U-04 회원 정보 수정 (F-MYP-02). 저장하거나 취소하면 U-02 마이페이지로 돌아간다.
// 소셜 제공자는 바꿀 수 없다. 닉네임은 중복 불가(서버가 최종 확인), 휴대전화는 형식만 검사.
const providerName = { KAKAO: '카카오', GOOGLE: '구글' }

export default function ProfileEditPage() {
  const navigate = useNavigate()
  const [values, setValues] = useState(sampleProfile)
  const [errors, setErrors] = useState({})
  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))
  const input = (key, props = {}) => (
    <input id={`pf-${key}`} value={values[key]} onChange={set(key)}
      aria-invalid={Boolean(errors[key])} aria-describedby={errors[key] ? `pf-${key}-error` : undefined} {...props} />
  )

  const handleSubmit = (e) => {
    e.preventDefault()
    const found = validateProfile(values)
    setErrors(found)
    if (Object.keys(found).length) {
      document.getElementById(`pf-${Object.keys(found)[0]}`)?.focus()
      return
    }
    // TODO: PATCH /api/members/me 연결
    navigate('/my', { state: { message: '회원 정보를 저장했어요.' } })
  }

  return (
    <div className="my-sub">
      <MyHead eyebrow="Profile" title="회원 정보 수정" desc="(선택) 표시가 없는 항목은 모두 입력해 주세요. 마케팅 수신은 언제든 바꿀 수 있어요." />

      <form className="my-form" onSubmit={handleSubmit} noValidate>
        <div className="my-card">
          <FormField id="pf-name" label="이름" error={errors.name}>{input('name', { autoComplete: 'name' })}</FormField>
          <FormField id="pf-nickname" label="닉네임" error={errors.nickname} hint="2~12자, 다른 회원과 겹칠 수 없어요.">{input('nickname', { autoComplete: 'nickname' })}</FormField>
          <FormField id="pf-email" label="이메일" error={errors.email}>{input('email', { type: 'email', autoComplete: 'email' })}</FormField>
          <FormField id="pf-phone" label="휴대전화" error={errors.phone} hint="예) 010-1234-5678">{input('phone', { type: 'tel', autoComplete: 'tel' })}</FormField>
          <FormField id="pf-birthDate" label="생년월일" error={errors.birthDate}>{input('birthDate', { type: 'date', autoComplete: 'bday' })}</FormField>

          <div className="form-field">
            <span className="form-label">연동 계정</span>
            <p className="form-static">{providerName[values.provider]} <span className="muted">· 소셜 계정은 바꿀 수 없어요</span></p>
          </div>

          <label className="check-field">
            <input type="checkbox" checked={values.marketingAgreed} onChange={set('marketingAgreed')} />
            <span>이벤트·신상품 소식 받기 <span className="muted">(선택)</span></span>
          </label>
        </div>

        <div className="my-actions">
          <Link className="btn secondary" to="/my">취소</Link>
          <button type="submit" className="btn">저장</button>
        </div>
      </form>
    </div>
  )
}
