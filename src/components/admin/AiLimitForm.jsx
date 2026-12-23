import { useState } from 'react'
import { fetchAiPolicies, updateAiPolicies } from '../../api/adminAiPolicyApi.js'
import { useMemberRequest } from '../../hooks/useMemberRequest.js'
import { LoadState } from '../common/LoadState.jsx'

const noSample = () => null

// 실제 로그인용 AI 운영 설정. 서버가 지키는 회원 하루 한도만 보여 주고 바꾼다.
// 예산·검색 기준은 서버가 아직 쓰지 않아서, 바꿔도 되는 것처럼 보이지 않게 뺐다(샘플 로그인에서만 보인다)
export function AiLimitForm() {
  const request = useMemberRequest({}, fetchAiPolicies, noSample)
  if (!request.data) return <LoadState request={request} loading="설정을 불러오는 중이에요…" title="설정을 불러오지 못했어요" />
  return <Fields loaded={request.data} />
}

const toForm = (policies) => Object.fromEntries(policies.map((p) => [p.code, String(p.value)]))

function Fields({ loaded }) {
  const [policies, setPolicies] = useState(loaded)
  const [values, setValues] = useState(() => toForm(loaded))
  const [errors, setErrors] = useState({})
  const [notice, setNotice] = useState({ text: '' })
  const [saving, setSaving] = useState(false)
  const changed = policies.filter((p) => values[p.code] !== String(p.value))

  const handleSave = async (e) => {
    e.preventDefault()
    const found = Object.fromEntries(changed
      .filter((p) => !/^\d+$/.test(values[p.code]) || Number(values[p.code]) < p.min || Number(values[p.code]) > p.max)
      .map((p) => [p.code, `${p.min}~${p.max} 사이의 정수로 입력해 주세요.`]))
    setErrors(found)
    setNotice({ text: '' })
    const [firstError] = Object.keys(found)
    if (firstError) { document.getElementById(`pol-${firstError}`)?.focus(); return }
    setSaving(true)
    try {
      const next = await updateAiPolicies(Object.fromEntries(changed.map((p) => [p.code, Number(values[p.code])])))
      setPolicies(next)
      setValues(toForm(next))
      setNotice({ text: '설정을 저장했어요. 다음 요청부터 바로 적용돼요.' })
    } catch (error) {
      if (error.status === 400) setErrors(error.fieldErrors)
      setNotice({ text: error.status === 400 ? '입력한 값을 확인해 주세요.' : '설정을 저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.', error: true })
    } finally {
      setSaving(false)
    }
  }

  return (
    <form className="admin-policy-form" onSubmit={handleSave} noValidate>
      {notice.text && <p className={`notice${notice.error ? ' notice-error' : ''}`} role={notice.error ? 'alert' : 'status'}>{notice.text}</p>}
      <section className="admin-section" aria-labelledby="pol-limits">
        <h2 id="pol-limits">회원 하루 이용 한도</h2>
        <div className="admin-policy-grid">
          {policies.map((p) => (
            <div key={p.code} className={`form-field${errors[p.code] ? ' has-error' : ''}`}>
              <label htmlFor={`pol-${p.code}`}>{p.label}</label>
              <div className="admin-unit">
                <input id={`pol-${p.code}`} type="number" min={p.min} max={p.max} step="1" value={values[p.code]} disabled={saving}
                  aria-invalid={Boolean(errors[p.code])} aria-describedby={`pol-${p.code}-help`}
                  onChange={(e) => { setValues({ ...values, [p.code]: e.target.value }); setErrors({ ...errors, [p.code]: undefined }) }} />
                {p.unit}
              </div>
              <p id={`pol-${p.code}-help`} className={errors[p.code] ? 'field-error' : 'field-hint'}>
                {errors[p.code] || `지금 적용값 ${p.value}${p.unit} · ${p.min}~${p.max}`}
              </p>
            </div>
          ))}
        </div>
        <p className="field-hint">0으로 두면 그 기능을 쓸 수 없어요. 한국 시각 자정에 다시 채워지고, 실패한 요청은 세지 않아요.</p>
        <p className="field-hint">가구 배치는 유료 AI를 쓰지 않지만 한 번에 1분 가까이 서버를 써요. 서버가 느려지면 한도를 줄여 주세요.</p>
      </section>
      <div className="admin-submit">
        <button type="button" className="btn secondary" disabled={!changed.length || saving} onClick={() => { setValues(toForm(policies)); setErrors({}) }}>되돌리기</button>
        <button type="submit" className="btn" disabled={!changed.length || saving}>{saving ? '저장 중…' : '설정 저장'}</button>
      </div>
    </form>
  )
}
