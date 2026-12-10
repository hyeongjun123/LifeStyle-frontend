import { useState } from 'react'
import { quantityLimitMessage } from '../../utils/quantity.js'
import { QuantityInput } from '../common/QuantityInput.jsx'

export function QuantityStepper({ item, onChange }) {
  const [note, setNote] = useState('')
  return (
    <div className="qty-wrap">
      <QuantityInput value={item.quantity} stock={item.stock} label={`${item.product.name} 수량`}
        onChange={(n) => { setNote(''); onChange(n) }} onExceed={() => setNote(quantityLimitMessage(item.stock))} />
      {note && <p className="qty-note" role="status">{note}</p>}
    </div>
  )
}
