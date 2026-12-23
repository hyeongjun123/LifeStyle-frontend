import { useState } from 'react'
import { validateAddress } from '../../utils/addressRules.js'
import { AddressSearch } from '../common/AddressSearch.jsx'

const validate = (v) => ({
  ...(v.label.trim() ? {} : { label: '배송지 이름을 입력해 주세요. 예) 집, 회사' }),
  ...validateAddress(v),
})

/** 배송지 등록·수정 입력. onSave는 저장하고, 실패하면 { 입력칸 이름 또는 form: 문구 }를 돌려준다 */
export function AddressForm({ initial, onSave, onCancel, isFirst = false, busy }) {
  const [v, setV] = useState(initial)
  const [errors, setErrors] = useState({})
  const set = (key) => (e) => setV((p) => ({ ...p, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))
  const fixedDefault = isFirst || initial.isDefault // 기본 배송지는 다른 곳을 기본으로 지정해야 바뀐다
  const field = (key, label, props = {}) => (
    <div className={`form-field${errors[key] ? ' has-error' : ''}`}>
      <label htmlFor={`ad-${key}`}>{label}</label>
      <input id={`ad-${key}`} value={v[key]} onChange={set(key)} aria-invalid={Boolean(errors[key])}
        aria-describedby={errors[key] ? `ad-${key}-error` : undefined} {...props} />
      {errors[key] && <p id={`ad-${key}-error`} className="field-error">{errors[key]}</p>}
    </div>
  )
  const handleFound = (found) => {
    setV((p) => ({ ...p, ...found }))
    setErrors((x) => ({ ...x, postalCode: undefined, address: undefined }))
  }
  const handleSubmit = async (e) => {
    e.preventDefault()
    const found = validate(v)
    setErrors(found)
    if (Object.keys(found).length) {
      document.getElementById(`ad-${Object.keys(found)[0]}`)?.focus()
      return
    }
    const failed = await onSave({ ...v, isDefault: v.isDefault || isFirst }, initial.isDefault)
    if (failed) setErrors(failed)
  }
  return (
    <form className="my-card address-form" onSubmit={handleSubmit} noValidate>
      <h2 className="my-block-title">{initial.addressId ? '배송지 수정' : '새 배송지'}</h2>
      <div className="form-row">
        {field('label', '배송지 이름', { autoFocus: true, maxLength: 80 })}
        {field('recipient', '받는 분', { autoComplete: 'name', maxLength: 100 })}
      </div>
      {field('phone', '연락처', { type: 'tel', autoComplete: 'tel', placeholder: '010-1234-5678' })}
      <div className="form-row form-row--postal">
        {field('postalCode', '우편번호', { inputMode: 'numeric', autoComplete: 'postal-code', maxLength: 5 })}
        <AddressSearch onSelect={handleFound} detailId="ad-detailAddress" />
        {field('address', '주소', { autoComplete: 'address-line1', maxLength: 500 })}
      </div>
      {field('detailAddress', '상세 주소 (선택)', { autoComplete: 'address-line2', maxLength: 500, placeholder: '동·호수 등' })}
      <label className="check-field">
        <input type="checkbox" checked={v.isDefault || isFirst} disabled={fixedDefault} onChange={set('isDefault')} />
        <span>기본 배송지로 지정{isFirst && <span className="muted"> · 첫 배송지는 기본 배송지가 돼요</span>}
          {initial.isDefault && <span className="muted"> · 바꾸려면 다른 배송지를 기본으로 지정해 주세요</span>}</span>
      </label>
      {errors.form && <p className="field-error" role="alert">{errors.form}</p>}
      <div className="my-actions">
        <button type="button" className="btn secondary" onClick={onCancel}>취소</button>
        <button type="submit" className="btn" disabled={busy}>{busy ? '저장하는 중…' : '저장'}</button>
      </div>
    </form>
  )
}
