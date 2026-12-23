import { useState } from 'react'
import { AddressSearch } from './AddressSearch.jsx'

/**
 * 우편번호·주소·상세 주소 입력 묶음 (F-MYP-06, F-ORD-02). 배송지 관리와 주문서가 같이 쓴다.
 * 우편번호와 주소는 검색으로만 채우고, 검색을 불러오지 못했을 때만 직접 입력할 수 있다.
 * 값이 바뀌면 onChange({ 바뀐 칸: 값 })을 부른다. 입력칸 id는 `${prefix}-postalCode`처럼 붙는다
 */
export function AddressFields({ prefix, values, errors, onChange }) {
  const [manual, setManual] = useState(false)
  const input = (key, label, props) => (
    <input id={`${prefix}-${key}`} aria-label={label} placeholder={label} value={values[key]} onChange={(e) => onChange({ [key]: e.target.value })}
      aria-invalid={Boolean(errors[key])} aria-describedby={errors[key] ? `${prefix}-${key}-error` : undefined} {...props} />
  )
  const message = (key) => errors[key] && <p id={`${prefix}-${key}-error`} className="field-error">{errors[key]}</p>
  const invalid = (key) => (errors[key] ? ' has-error' : '')

  return (
    <div className="address-fields" role="group" aria-labelledby={`${prefix}-address-title`}>
      <span id={`${prefix}-address-title`} className="form-label">주소 정보</span>
      <div className={`form-field${invalid('postalCode')}`}>
        <div className="address-zip">
          {input('postalCode', '우편번호', { readOnly: !manual, inputMode: 'numeric', maxLength: 5 })}
          <AddressSearch onSelect={onChange} onFail={() => setManual(true)} detailId={`${prefix}-detailAddress`} />
        </div>
        {message('postalCode')}
      </div>
      <div className={`form-field${invalid('address')}`}>
        {input('address', '주소', { readOnly: !manual, maxLength: 500 })}
        {message('address')}
      </div>
      <div className={`form-field${invalid('detailAddress')}`}>
        {input('detailAddress', '상세 주소 (선택) · 동·호수 등', { autoComplete: 'address-line2', maxLength: 500 })}
        {message('detailAddress')}
      </div>
    </div>
  )
}
