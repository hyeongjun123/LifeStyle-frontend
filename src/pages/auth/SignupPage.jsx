import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { signup } from '../../api/authApi.js'
import { isBackendOff } from '../../api/client.js'
import { useAuth } from '../../auth/AuthContext.jsx'
import { FormField } from '../../components/common/FormField.jsx'
import { termsOfService } from '../../data/terms.js'
import { usePageTitle } from '../../hooks/usePageTitle.js'
import { validateProfile } from '../../utils/profileRules.js'

// A-02 추가 정보 입력 = 회원가입 (F-MEM-02). 소셜 인증만 끝난 신규 회원이 온다.
// 이메일·이름·닉네임·휴대전화·생년월일과 필수 동의(이용약관·개인정보), 마케팅 수신(선택)을 받는다.
// 자체 비밀번호와 배송지는 받지 않는다. 가입이 끝나면 로그인 상태가 되고 원래 보던 화면으로 돌아간다.
// API: POST /api/auth/signup → 닉네임 중복 409, 소셜 인증 정보가 없으면 401
const blank = { email: '', name: '', nickname: '', phone: '', birthDate: '' }
const today = new Date().toLocaleDateString('sv-SE') // 생년월일 최대값
const agreementsInfo = [
  { key: 'termsAgreed', label: '이용약관 동의', required: true, articles: termsOfService },
  { key: 'privacyAgreed', label: '개인정보 수집·이용 동의', required: true,
    text: '수집 항목: 이메일, 이름, 닉네임, 휴대전화, 생년월일, 소셜 계정 식별값. 목적: 회원 관리, 주문·배송. 보관: 탈퇴 시까지(주문 기록은 비식별 보존).',
    fullText: '/privacy' },
  { key: 'marketingAgreed', label: '이벤트·신상품 소식 받기', required: false,
    text: '신상품과 이벤트 소식을 보내 드려요. 동의하지 않아도 가입할 수 있고, 마이페이지에서 언제든 바꿀 수 있어요.' },
]

export default function SignupPage() {
  usePageTitle('추가 정보 입력')
  const navigate = useNavigate()
  const { isMember, refresh, peekReturn, devLogin } = useAuth()
  const [values, setValues] = useState(blank)
  const [agree, setAgree] = useState({ termsAgreed: false, privacyAgreed: false, marketingAgreed: false })
  const [open, setOpen] = useState('')
  const [errors, setErrors] = useState({})
  const [failure, setFailure] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (isMember && !submitting) return <Navigate to="/" replace />

  const allAgreed = agreementsInfo.every((a) => agree[a.key])
  const set = (key) => (e) => { setValues((v) => ({ ...v, [key]: e.target.value })); setErrors((x) => ({ ...x, [key]: undefined })) }
  const toggle = (key) => { setAgree((a) => ({ ...a, [key]: !a[key] })); setErrors((x) => ({ ...x, agreements: undefined })) }
  const handleToggleAll = () => {
    const next = !allAgreed
    setAgree({ termsAgreed: next, privacyAgreed: next, marketingAgreed: next })
    setErrors((x) => ({ ...x, agreements: undefined }))
  }
  const input = (key, props = {}) => (
    <input id={`su-${key}`} value={values[key]} onChange={set(key)}
      aria-invalid={Boolean(errors[key])} aria-describedby={errors[key] ? `su-${key}-error` : undefined} {...props} />
  )
  const finish = () => { const back = peekReturn(); navigate(back?.path || '/', { replace: true, state: back?.state }) }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const found = validateProfile(values)
    if (!agree.termsAgreed || !agree.privacyAgreed) found.agreements = '필수 약관에 동의해 주세요.'
    setErrors(found)
    const first = Object.keys(found)[0]
    if (first) { document.getElementById(first === 'agreements' ? 'su-agree-all' : `su-${first}`)?.focus(); return }

    setFailure('')
    setSubmitting(true)
    const form = { ...values, nickname: values.nickname.trim(), ...agree }
    try {
      await signup(form)
      await refresh() // 로그인 상태가 되면 원래 화면으로 돌아간다
      finish()
    } catch (error) {
      setSubmitting(false)
      if (error.code === 'ALREADY_SIGNED_UP') {
        setFailure('이미 가입된 계정이에요. 다시 로그인해 주세요.')
      } else if (error.status === 409) {
        setErrors({ nickname: '이미 쓰고 있는 닉네임이에요.' }); document.getElementById('su-nickname')?.focus()
      } else if (error.status === 400 && error.errors?.length) {
        setErrors(error.fieldErrors)
      } else if (error.status === 401 || error.status === 403) {
        setFailure('소셜 로그인 정보가 만료됐어요. 다시 로그인해 주세요.')
      } else if (devLogin && isBackendOff(error)) {
        // 개발용: 백엔드를 끄고 화면을 확인할 때는 샘플 회원으로 가입된 것처럼 이어 간다
        setSubmitting(true)
        devLogin('USER', form.nickname)
        finish()
      } else {
        setFailure('가입하지 못했어요. 잠시 뒤 다시 시도해 주세요.')
      }
    }
  }

  return (
    <div className="cart-page signup-page">
      <section className="signup-card" aria-labelledby="signup-title">
        <p className="eyebrow">Join</p>
        <h1 id="signup-title">추가 정보 입력</h1>
        <p className="muted">소셜 계정 인증이 끝났어요. 아래 정보만 입력하면 가입이 완료돼요.<br />비밀번호와 배송지는 받지 않아요.</p>

        {failure && (
          <p className="notice notice-error" role="alert">
            {failure} <Link className="link" to="/login">다시 로그인</Link>
          </p>
        )}

        <form className="signup-form" onSubmit={handleSubmit} noValidate>
          <div className="form-row">
            <FormField id="su-name" label="이름" error={errors.name}>{input('name', { autoComplete: 'name' })}</FormField>
            <FormField id="su-nickname" label="닉네임" error={errors.nickname} hint="2~12자, 다른 회원과 겹칠 수 없어요.">
              {input('nickname', { autoComplete: 'nickname', maxLength: 12 })}
            </FormField>
          </div>
          <FormField id="su-email" label="이메일" error={errors.email} hint="주문 안내를 받을 이메일이에요.">
            {input('email', { type: 'email', autoComplete: 'email' })}
          </FormField>
          <div className="form-row">
            <FormField id="su-phone" label="휴대전화" error={errors.phone} hint="예) 010-1234-5678">
              {input('phone', { type: 'tel', autoComplete: 'tel' })}
            </FormField>
            <FormField id="su-birthDate" label="생년월일" error={errors.birthDate}>
              {input('birthDate', { type: 'date', autoComplete: 'bday', max: today })}
            </FormField>
          </div>

          <fieldset className="agree-box" aria-describedby={errors.agreements ? 'su-agree-error' : undefined}>
            <legend className="sr">약관 동의</legend>
            <label className="agree-all">
              <input id="su-agree-all" type="checkbox" checked={allAgreed} onChange={handleToggleAll} />
              <span>전체 동의 <span className="muted">(선택 항목 포함)</span></span>
            </label>
            <ul>
              {agreementsInfo.map((a) => (
                <li key={a.key}>
                  <div className="agree-row">
                    <label className="check-inline">
                      <input type="checkbox" checked={agree[a.key]} onChange={() => toggle(a.key)} />
                      <span><span className={a.required ? 'req' : 'opt'}>[{a.required ? '필수' : '선택'}]</span> {a.label}</span>
                    </label>
                    <button type="button" className="link agree-view" aria-expanded={open === a.key}
                      onClick={() => setOpen(open === a.key ? '' : a.key)}>{open === a.key ? '닫기' : '보기'}</button>
                  </div>
                  {open === a.key && (a.articles ? <AgreementArticles label={a.label} articles={a.articles} /> : (
                    <p className="agree-text">{a.text}
                      {/* 입력하던 가입 정보가 사라지지 않게 전문은 새 탭에서 연다 */}
                      {a.fullText && <> <a className="link" href={a.fullText} target="_blank" rel="noreferrer">개인정보처리방침 전문 보기<span className="sr"> (새 탭)</span></a></>}
                    </p>
                  ))}
                </li>
              ))}
            </ul>
            {errors.agreements && <p id="su-agree-error" className="field-error" role="alert">{errors.agreements}</p>}
          </fieldset>

          <button type="submit" className="btn signup-submit" disabled={submitting}>{submitting ? '가입하는 중…' : '가입 완료'}</button>
        </form>
      </section>
    </div>
  )
}

// 전문은 길어서 칸 안에서 스크롤한다. 키보드로도 스크롤할 수 있게 초점을 받는다
function AgreementArticles({ label, articles }) {
  return (
    <div className="agree-text agree-articles" role="region" aria-label={`${label} 전문`} tabIndex={0}>
      {articles.map(({ title, items }) => (
        <section key={title}>
          <h2>{title}</h2>
          <ol>{items.map((item) => <li key={item}>{item}</li>)}</ol>
        </section>
      ))}
    </div>
  )
}
