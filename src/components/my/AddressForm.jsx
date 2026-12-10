import { useState } from 'react'

function validate(v) {
  const e = {}
  if (!v.label.trim()) e.label = '배송지 이름을 입력해 주세요. 예) 집, 회사'
  if (!v.recipient.trim()) e.recipient = '받는 분을 입력해 주세요.'
  if (!/^0\d{1,2}-?\d{3,4}-?\d{4}$/.test(v.phone)) e.phone = '연락처 형식을 확인해 주세요. 예) 010-1234-5678'
  if (!v.address.trim()) e.address = '주소를 입력해 주세요.'
  return e
}

export function AddressForm({ initial, onSave, onCancel, isFirst }) {
  const [v, setV] = useState(initial)
  const [errors, setErrors] = useState({})
  const set = (key) => (e) => setV((p) => ({ ...p, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))
  const field = (key, label, props = {}) => (
    <div className={`form-field${errors[key] ? ' has-error' : ''}`}>
      <label htmlFor={`ad-${key}`}>{label}</label>
      <input id={`ad-${key}`} value={v[key]} onChange={set(key)} aria-invalid={Boolean(errors[key])}
        aria-describedby={errors[key] ? `ad-${key}-error` : undefined} {...props} />
      {errors[key] && <p id={`ad-${key}-error`} className="field-error">{errors[key]}</p>}
    </div>
  )
  const handleSubmit = (e) => {
    e.preventDefault()
    const found = validate(v)
    setErrors(found)
    if (Object.keys(found).length) {
      document.getElementById(`ad-${Object.keys(found)[0]}`)?.focus()
      return
    }
    onSave({ ...v, isDefault: v.isDefault || isFirst })
  }
  return (
    <form className="my-card address-form" onSubmit={handleSubmit} noValidate>
      <h2 className="my-block-title">{initial.addressId ? '배송지 수정' : '새 배송지'}</h2>
      <div className="form-row">
        {field('label', '배송지 이름', { autoFocus: true })}
        {field('recipient', '받는 분', { autoComplete: 'name' })}
      </div>
      {field('phone', '연락처', { type: 'tel', autoComplete: 'tel' })}
      {field('address', '주소', { autoComplete: 'street-address' })}
      <label className="check-field">
        <input type="checkbox" checked={v.isDefault || isFirst} disabled={isFirst} onChange={set('isDefault')} />
        <span>기본 배송지로 지정{isFirst && <span className="muted"> · 첫 배송지는 기본 배송지가 돼요</span>}</span>
      </label>
      <div className="my-actions">
        <button type="button" className="btn secondary" onClick={onCancel}>취소</button>
        <button type="submit" className="btn">저장</button>
      </div>
    </form>
  )
}
