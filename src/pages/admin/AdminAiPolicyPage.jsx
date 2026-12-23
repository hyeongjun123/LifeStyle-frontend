import { useState } from 'react'
import { useCart } from '../../cart/cartStore.js'
import { AiLimitForm } from '../../components/admin/AiLimitForm.jsx'
import { MyHead } from '../../components/common/MyHead.jsx'
import { aiEnvSettings, aiPolicy, aiPolicyMeta, aiSpend, saveAiPolicy } from '../../data/sampleAdminOps.js'
import { won } from '../../utils/format.js'

// M-07 AI 운영 설정 (F-ADM-16). 회원 하루 한도·일일/월간 예산·검색 기준값을 바꾼다.
// 비밀값·모델·처리 제한 시간·재시도는 서버 환경 설정이라 여기서 못 바꾸고 보기만 한다.
// API: GET /api/admin/ai-policy · PUT /api/admin/ai-policy [{ policyCode, policyValue }] (음수·범위 밖은 400)
// 실제 로그인은 서버가 지키는 하루 한도(피팅·가구 배치)만 바꾼다(AiLimitForm). 샘플 로그인은 전체 화면을 샘플로 보여 준다
const toForm = () => Object.fromEntries(aiPolicy.map((p) => [p.code, String(p.value)]))

export default function AdminAiPolicyPage() {
  if (useCart().source === 'sample') return <SamplePolicyPage />
  return (
    <div className="my-sub admin-page">
      <MyHead eyebrow="AI Policy" title="AI 운영 설정" desc="회원이 하루에 쓸 수 있는 AI 기능 횟수를 정해요." />
      <AiLimitForm />
    </div>
  )
}

function SamplePolicyPage() {
  const [values, setValues] = useState(toForm)
  const [errors, setErrors] = useState({})
  const [notice, setNotice] = useState('')
  const groups = [...new Set(aiPolicy.map((p) => p.group))]
  const changed = aiPolicy.some((p) => String(p.value) !== values[p.code])
  const budget = (used, code) => {
    const limit = aiPolicy.find((p) => p.code === code).value
    return { used, limit, pct: limit ? Math.min(100, Math.round((used / limit) * 100)) : 100 }
  }
  const spend = [['오늘', budget(aiSpend.today, 'DAILY_BUDGET')], ['이번 달', budget(aiSpend.month, 'MONTHLY_BUDGET')]]

  const handleSave = (e) => {
    e.preventDefault()
    const r = saveAiPolicy(values)
    if (r.errors) { setErrors(r.errors); setNotice(''); document.getElementById(`pol-${Object.keys(r.errors)[0]}`)?.focus(); return }
    setErrors({})
    setValues(toForm())
    setNotice('설정을 저장했어요. 다음 요청부터 바로 적용돼요.')
  }

  return (
    <form className="my-sub admin-page" onSubmit={handleSave} noValidate>
      <MyHead eyebrow="AI Policy" title="AI 운영 설정" desc={`AI 이용 한도와 예산, 검색 기준을 정해요. 마지막 변경 ${aiPolicyMeta.updatedAt} · ${aiPolicyMeta.updatedBy}`} />
      {notice && <p className="notice" role="status">{notice}</p>}

      <section className="admin-section" aria-labelledby="pol-spend">
        <h2 id="pol-spend">예산 사용 현황 <span className="muted">· 모의 집계, 한국 시각 자정·매월 1일에 초기화</span></h2>
        {spend.map(([label, b]) => (
          <div key={label} className="admin-meter">
            <p><strong>{label}</strong> {won(b.used)} / {won(b.limit)} <span className="muted">({b.pct}%)</span></p>
            <div className="admin-meter-bar" role="meter" aria-label={`${label} 예산 사용률`} aria-valuenow={b.pct} aria-valuemin={0} aria-valuemax={100}>
              <span style={{ width: `${b.pct}%` }} className={b.pct >= 90 ? 'is-high' : ''} />
            </div>
          </div>
        ))}
        <p className="field-hint">하루·월 예산 중 하나라도 다 쓰면 AI 기능만 막고, 일반 쇼핑은 계속 쓸 수 있어요.</p>
      </section>

      {groups.map((g) => (
        <section key={g} className="admin-section" aria-label={g}>
          <h2>{g}</h2>
          <div className="admin-policy-grid">
            {aiPolicy.filter((p) => p.group === g).map((p) => (
              <div key={p.code} className={`form-field${errors[p.code] ? ' has-error' : ''}`}>
                <label htmlFor={`pol-${p.code}`}>{p.label}</label>
                <div className="admin-unit">
                  <input id={`pol-${p.code}`} type="number" min={p.min} max={p.max} step={p.step} value={values[p.code]}
                    aria-invalid={Boolean(errors[p.code])} aria-describedby={`pol-${p.code}-help`}
                    onChange={(e) => { setValues({ ...values, [p.code]: e.target.value }); setErrors({ ...errors, [p.code]: undefined }) }} />
                  {p.unit}
                </div>
                <p id={`pol-${p.code}-help`} className={errors[p.code] ? 'field-error' : 'field-hint'}>
                  {errors[p.code] || `지금 적용값 ${p.value.toLocaleString('ko-KR')}${p.unit} · ${p.min.toLocaleString('ko-KR')}~${p.max.toLocaleString('ko-KR')}`}
                </p>
              </div>
            ))}
          </div>
        </section>
      ))}

      <section className="admin-section" aria-labelledby="pol-env">
        <h2 id="pol-env">환경 설정 <span className="muted">· 서버에서만 바꿔요</span></h2>
        <dl className="admin-dl">{aiEnvSettings.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        <p className="field-hint">API 키 같은 비밀값은 환경 변수로만 관리하고 화면에 보여 주지 않아요.</p>
      </section>

      <div className="admin-submit">
        <button type="button" className="btn secondary" disabled={!changed} onClick={() => { setValues(toForm()); setErrors({}) }}>되돌리기</button>
        <button type="submit" className="btn" disabled={!changed}>설정 저장</button>
      </div>
    </form>
  )
}
