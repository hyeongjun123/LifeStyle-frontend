import { useState } from 'react'
import MyHead from '../../components/MyHead.jsx'
import { Empty } from '../../components/ui.jsx'
import { sampleAddresses } from '../../data/sampleMyPage.js'

// U-05 배송지 관리 (F-MYP-06). 여러 곳 등록·수정·삭제, 기본 배송지는 한 곳.
// 주소록을 바꿔도 이미 주문한 건의 배송지는 그대로다. API 연결 전 샘플 데이터.
const blank = { label: '', recipient: '', phone: '', address: '', isDefault: false }

function validate(v) {
  const e = {}
  if (!v.label.trim()) e.label = '배송지 이름을 입력해 주세요. 예) 집, 회사'
  if (!v.recipient.trim()) e.recipient = '받는 분을 입력해 주세요.'
  if (!/^0\d{1,2}-?\d{3,4}-?\d{4}$/.test(v.phone)) e.phone = '연락처 형식을 확인해 주세요. 예) 010-1234-5678'
  if (!v.address.trim()) e.address = '주소를 입력해 주세요.'
  return e
}

function AddressForm({ initial, onSave, onCancel, isFirst }) {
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
  const submit = (e) => {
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
    <form className="my-card address-form" onSubmit={submit} noValidate>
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

export default function AddressesPage() {
  const [list, setList] = useState(sampleAddresses)
  const [editing, setEditing] = useState(null) // null | 'new' | addressId
  const [message, setMessage] = useState('')

  // 기본 배송지는 한 곳: 새로 기본을 고르면 나머지는 해제
  const withDefault = (items, id) => items.map((a) => ({ ...a, isDefault: a.addressId === id }))

  const save = (data) => {
    setList((prev) => {
      const id = data.addressId ?? Math.max(0, ...prev.map((a) => a.addressId)) + 1
      const next = data.addressId ? prev.map((a) => (a.addressId === id ? { ...data } : a)) : [...prev, { ...data, addressId: id }]
      return data.isDefault ? withDefault(next, id) : next
    })
    setMessage(data.addressId ? '배송지를 수정했어요.' : '배송지를 추가했어요.')
    setEditing(null)
  }
  const remove = (a) => {
    if (a.isDefault && list.length > 1) { setMessage('기본 배송지는 다른 곳을 기본으로 지정한 뒤 삭제할 수 있어요.'); return }
    if (!window.confirm(`‘${a.label}’ 배송지를 삭제할까요?`)) return
    setList((prev) => prev.filter((x) => x.addressId !== a.addressId))
    setMessage('배송지를 삭제했어요.')
  }
  const makeDefault = (a) => {
    setList((prev) => withDefault(prev, a.addressId))
    setMessage(`‘${a.label}’을(를) 기본 배송지로 지정했어요.`)
  }

  const sorted = [...list].sort((a, b) => Number(b.isDefault) - Number(a.isDefault))
  return (
    <div className="my-sub">
      <MyHead eyebrow="Address Book" title="배송지 관리" desc="주문서에서 고를 배송지를 저장해 두세요. 주소를 바꿔도 이미 주문한 건에는 영향이 없어요.">
        {editing === null && <button type="button" className="btn" onClick={() => { setEditing('new'); setMessage('') }}>새 배송지 추가</button>}
      </MyHead>

      <p className="sr" role="status">{message}</p>
      {message && <p className="notice" aria-hidden="true">{message}</p>}

      {editing === 'new' && (
        <AddressForm initial={blank} isFirst={list.length === 0} onSave={save} onCancel={() => setEditing(null)} />
      )}

      {sorted.length > 0 ? (
        <ul className="address-list">
          {sorted.map((a) => editing === a.addressId ? (
            <li key={a.addressId}>
              <AddressForm initial={a} isFirst={list.length === 1} onSave={save} onCancel={() => setEditing(null)} />
            </li>
          ) : (
            <li key={a.addressId} className="my-card address-card">
              <div>
                <p className="address-name">{a.isDefault && <span className="tag-default">기본</span>} {a.label}</p>
                <p>{a.recipient} · {a.phone}</p>
                <p className="muted">{a.address}</p>
              </div>
              <div className="address-actions">
                {!a.isDefault && <button type="button" className="link" onClick={() => makeDefault(a)}>기본으로 지정</button>}
                <button type="button" className="btn secondary" onClick={() => { setEditing(a.addressId); setMessage('') }}>수정</button>
                <button type="button" className="btn secondary" onClick={() => remove(a)}>삭제</button>
              </div>
            </li>
          ))}
        </ul>
      ) : editing !== 'new' && (
        <Empty title="저장된 배송지가 없어요" desc="자주 쓰는 주소를 저장해 두면 주문할 때 바로 고를 수 있어요." />
      )}
    </div>
  )
}
