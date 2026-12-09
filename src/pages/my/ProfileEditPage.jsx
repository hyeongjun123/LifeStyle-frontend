import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import MyHead from '../../components/MyHead.jsx'
import { sampleProfile } from '../../data/sampleMyPage.js'

// U-04 회원 정보 수정 (F-MYP-02). 저장하거나 취소하면 U-02 마이페이지로 돌아간다.
// 소셜 제공자는 바꿀 수 없다. 닉네임은 중복 불가(서버가 최종 확인), 휴대전화는 형식만 검사.
const providerName = { KAKAO: '카카오', GOOGLE: '구글' }
const takenNicknames = ['관리자', '운영자'] // 서버 중복 검사 전 화면 확인용 예시

function validate(v) {
  const e = {}
  if (!v.name.trim()) e.name = '이름을 입력해 주세요.'
  if (!v.nickname.trim()) e.nickname = '닉네임을 입력해 주세요.'
  else if (v.nickname.trim().length < 2 || v.nickname.trim().length > 12) e.nickname = '닉네임은 2~12자로 입력해 주세요.'
  else if (takenNicknames.includes(v.nickname.trim())) e.nickname = '이미 쓰고 있는 닉네임이에요.'
  if (!v.email.trim()) e.email = '이메일을 입력해 주세요.'
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) e.email = '이메일 형식을 확인해 주세요.'
  if (!v.phone.trim()) e.phone = '휴대전화 번호를 입력해 주세요.'
  else if (!/^01[016789]-?\d{3,4}-?\d{4}$/.test(v.phone)) e.phone = '휴대전화 번호 형식을 확인해 주세요. 예) 010-1234-5678'
  if (!v.birthDate) e.birthDate = '생년월일을 입력해 주세요.'
  return e
}

function Field({ id, label, error, hint, children }) {
  return (
    <div className={`form-field${error ? ' has-error' : ''}`}>
      <label htmlFor={id}>{label}</label>
      {children}
      {error ? <p id={`${id}-error`} className="field-error">{error}</p> : hint && <p className="field-hint">{hint}</p>}
    </div>
  )
}

export default function ProfileEditPage() {
  const navigate = useNavigate()
  const [values, setValues] = useState(sampleProfile)
  const [errors, setErrors] = useState({})
  const set = (key) => (e) => setValues((v) => ({ ...v, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))
  const input = (key, props = {}) => (
    <input id={`pf-${key}`} value={values[key]} onChange={set(key)}
      aria-invalid={Boolean(errors[key])} aria-describedby={errors[key] ? `pf-${key}-error` : undefined} {...props} />
  )

  const submit = (e) => {
    e.preventDefault()
    const found = validate(values)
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

      <form className="my-form" onSubmit={submit} noValidate>
        <div className="my-card">
          <Field id="pf-name" label="이름" error={errors.name}>{input('name', { autoComplete: 'name' })}</Field>
          <Field id="pf-nickname" label="닉네임" error={errors.nickname} hint="2~12자, 다른 회원과 겹칠 수 없어요.">{input('nickname', { autoComplete: 'nickname' })}</Field>
          <Field id="pf-email" label="이메일" error={errors.email}>{input('email', { type: 'email', autoComplete: 'email' })}</Field>
          <Field id="pf-phone" label="휴대전화" error={errors.phone} hint="예) 010-1234-5678">{input('phone', { type: 'tel', autoComplete: 'tel' })}</Field>
          <Field id="pf-birthDate" label="생년월일" error={errors.birthDate}>{input('birthDate', { type: 'date', autoComplete: 'bday' })}</Field>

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
