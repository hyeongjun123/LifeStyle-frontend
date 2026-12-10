import { useRef, useState } from 'react'
import { maxQuantity, readQuantity } from '../../utils/quantity.js'

// 수량 칸. 상품 상세, 장바구니, AI 검색 담기 창에서 같이 쓴다.
// 숫자를 지우고 다시 적는 동안은 적은 글자를 그대로 보여 주고, 쓸 수 있는 수량일 때만 onChange로 알린다.
// 칸을 벗어나거나 Enter를 누르면 넘친 수량은 최대 수량으로 맞추고, 비워 둔 칸은 적기 전 수량으로 되돌린다.
export function QuantityInput({ value, stock, label = '수량', onChange, onExceed }) {
  const [draft, setDraft] = useState(null) // 적는 중인 글자. null이면 value를 보여 준다
  const before = useRef(value) // 적기 전 수량
  const max = maxQuantity(stock)

  const step = (next) => {
    setDraft(null)
    if (next > max) onExceed(); else onChange(next)
  }
  const handleChange = (e) => {
    if (draft === null) before.current = value
    setDraft(e.target.value)
    const typed = readQuantity(e.target.value, max)
    if (typed.over) onExceed(); else if (typed.value) onChange(typed.value)
  }
  const handleCommit = () => {
    if (draft === null) return
    const typed = readQuantity(draft, max)
    if (typed.over) { onChange(typed.value); onExceed() } else if (!typed.value) onChange(before.current)
    setDraft(null)
  }

  return (
    <div className="qty" role="group" aria-label={label}>
      <button type="button" aria-label="수량 하나 줄이기" disabled={value <= 1} onClick={() => step(value - 1)}>−</button>
      <input type="number" inputMode="numeric" min="1" max={max} aria-label={label} value={draft ?? value}
        onChange={handleChange} onBlur={handleCommit} onKeyDown={(e) => { if (e.key === 'Enter') handleCommit() }} />
      <button type="button" aria-label="수량 하나 늘리기" onClick={() => step(value + 1)}>+</button>
    </div>
  )
}
