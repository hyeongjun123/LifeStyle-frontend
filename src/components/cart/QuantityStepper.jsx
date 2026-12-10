import { useState } from 'react'
import { MAX_QUANTITY } from '../../data/sampleCart.js'

export function QuantityStepper({ item, onChange }) {
  const max = Math.min(MAX_QUANTITY, item.stock)
  const [note, setNote] = useState('')
  const change = (next) => {
    if (next < 1) return
    if (next > max) { setNote(`재고가 ${item.stock}개 남아 있어요.`); return }
    setNote('')
    onChange(next)
  }
  const label = `${item.product.name} 수량`
  return (
    <div className="qty-wrap">
      <div className="qty" role="group" aria-label={label}>
        <button type="button" aria-label="수량 하나 줄이기" disabled={item.quantity <= 1} onClick={() => change(item.quantity - 1)}>−</button>
        <input type="number" inputMode="numeric" min="1" max={max} aria-label={label} value={item.quantity}
          onChange={(e) => { const n = Number.parseInt(e.target.value, 10); if (!Number.isNaN(n)) change(Math.max(1, n)) }} />
        <button type="button" aria-label="수량 하나 늘리기" onClick={() => change(item.quantity + 1)}>+</button>
      </div>
      {note && <p className="qty-note" role="status">{note}</p>}
    </div>
  )
}
