import { useState } from 'react'
import { productRanges } from '../../utils/productRanges.js'

export function ProductRangeFilter({ kind, params, onApply }) {
  const r = productRanges[kind]
  const [min, setMin] = useState(params.get(r.min) ?? '')
  const [max, setMax] = useState(params.get(r.max) ?? '')
  const [error, setError] = useState('')
  const handleSubmit = (e) => {
    e.preventDefault()
    if ([min, max].some((v) => v !== '' && !/^\d{1,9}$/.test(v))) { setError('0 이상의 숫자로 입력해 주세요.'); return }
    if (min !== '' && max !== '' && Number(min) > Number(max)) { setError('최소값이 최대값보다 클 수 없어요.'); return }
    setError('')
    onApply({ [r.min]: min, [r.max]: max })
  }
  return (
    <form className="range-filter" onSubmit={handleSubmit} noValidate>
      <div className="range-inputs">
        <input type="number" min="0" inputMode="numeric" value={min} placeholder="최소" aria-label={`${r.label} 최소 (${r.unit})`}
          onChange={(e) => setMin(e.target.value)} />
        <span aria-hidden="true">~</span>
        <input type="number" min="0" inputMode="numeric" value={max} placeholder="최대" aria-label={`${r.label} 최대 (${r.unit})`}
          onChange={(e) => setMax(e.target.value)} />
        <button type="submit" className="btn secondary">적용</button>
      </div>
      {error && <p className="field-error" role="alert">{error}</p>}
    </form>
  )
}
