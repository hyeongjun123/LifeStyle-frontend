import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { fetchMyInfo, providerLabel, updateMyInfo } from '../../api/memberApi.js'
import { useAuth } from '../../auth/AuthContext.jsx'
import { useCart } from '../../cart/cartStore.js'
import { FormField } from '../../components/common/FormField.jsx'
import { LoadState } from '../../components/common/LoadState.jsx'
import { MyHead } from '../../components/common/MyHead.jsx'
import { sampleMyInfo, saveSampleProfile } from '../../data/sampleMyPage.js'
import { useMemberRequest } from '../../hooks/useMemberRequest.js'
import { NICKNAME_MAX, NICKNAME_MIN, profileFailure, validateProfile } from '../../utils/profileRules.js'

// U-04 회원 정보 수정 (F-MYP-02). 저장하거나 취소하면 U-02 마이페이지로 돌아간다.
// 소셜 제공자는 바꿀 수 없다. 닉네임은 중복 불가(서버가 최종 확인), 휴대전화는 형식만 검사.
const today = new Date().toLocaleDateString('sv-SE') // 생년월일 최대값

export default function ProfileEditPage() {
  const request = useMemberRequest({}, fetchMyInfo, sampleMyInfo)
  return (
    <div className="my-sub">
      <MyHead eyebrow="Profile" title="회원 정보 수정" desc="(선택) 표시가 없는 항목은 모두 입력해 주세요. 마케팅 수신은 언제든 바꿀 수 있어요." />
      {request.data
        ? <ProfileForm initial={request.data} />
        : <LoadState request={request} loading="회원 정보를 불러오는 중이에요…" title="회원 정보를 불러오지 못했어요" />}
    </div>
  )
}

function ProfileForm({ initial }) {
  const navigate = useNavigate()
  const { updateNickname } = useAuth()
  const sample = useCart().source === 'sample'
  const [values, setValues] = useState(initial)
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const sending = useRef(false) // 화면이 다시 그려지기 전에 또 눌러도 한 번만 보낸다
  const set = (key) => (e) => {
    setValues((v) => ({ ...v, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))
    setErrors((x) => ({ ...x, [key]: undefined }))
  }
  const input = (key, props = {}) => (
    <input id={`pf-${key}`} value={values[key]} onChange={set(key)}
      aria-invalid={Boolean(errors[key])} aria-describedby={errors[key] ? `pf-${key}-error` : undefined} {...props} />
  )

  const showErrors = (found) => {
    setErrors(found)
    document.getElementById(`pf-${Object.keys(found)[0]}`)?.focus()
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (sending.current) return
    const form = { ...values }
    for (const key of ['email', 'name', 'nickname', 'phone']) form[key] = form[key].trim()
    const found = validateProfile(form)
    if (Object.keys(found).length) { showErrors(found); return }
    setErrors({})
    sending.current = true
    setSubmitting(true)
    try {
      if (sample) saveSampleProfile(form)
      else await updateMyInfo(form)
      updateNickname(form.nickname)
      navigate('/my', { state: { message: '회원 정보를 저장했어요.' } })
    } catch (error) {
      sending.current = false
      setSubmitting(false)
      showErrors(profileFailure(error))
    }
  }

  return (
    <form className="my-form" onSubmit={handleSubmit} noValidate>
      <div className="my-card">
        <FormField id="pf-name" label="이름" error={errors.name}>{input('name', { autoComplete: 'name', maxLength: 50 })}</FormField>
        <FormField id="pf-nickname" label="닉네임" error={errors.nickname} hint={`${NICKNAME_MIN}~${NICKNAME_MAX}자, 다른 회원과 겹칠 수 없어요.`}>{input('nickname', { autoComplete: 'nickname', maxLength: NICKNAME_MAX })}</FormField>
        <FormField id="pf-email" label="이메일" error={errors.email}>{input('email', { type: 'email', autoComplete: 'email', maxLength: 254 })}</FormField>
        <FormField id="pf-phone" label="휴대전화" error={errors.phone} hint="예) 010-1234-5678">{input('phone', { type: 'tel', autoComplete: 'tel' })}</FormField>
        <FormField id="pf-birthDate" label="생년월일" error={errors.birthDate}>{input('birthDate', { type: 'date', autoComplete: 'bday', min: '1900-01-01', max: today })}</FormField>

        <div className="form-field">
          <span className="form-label">연동 계정</span>
          <p className="form-static">{providerLabel[values.provider] ?? '없음'} <span className="muted">· 소셜 계정은 바꿀 수 없어요</span></p>
        </div>

        <label className="check-field">
          <input type="checkbox" checked={values.marketingAgreed} onChange={set('marketingAgreed')} />
          <span>이벤트·신상품 소식 받기 <span className="muted">(선택)</span></span>
        </label>
      </div>

      {errors.form && <p className="field-error" role="alert">{errors.form}</p>}
      <div className="my-actions">
        <Link className="btn secondary" to="/my">취소</Link>
        <button type="submit" className="btn" disabled={submitting}>{submitting ? '저장하는 중…' : '저장'}</button>
      </div>
    </form>
  )
}
