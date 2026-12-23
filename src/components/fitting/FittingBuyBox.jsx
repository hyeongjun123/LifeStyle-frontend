import { useState } from 'react'
import { addToCart, cartErrorMessage } from '../../cart/cartStore.js'
import { CartAddedDialog } from '../cart/CartAddedDialog.jsx'
import { OptionPicker } from '../product/OptionPicker.jsx'
import { firstPick } from '../../utils/productOptions.js'
import { won } from '../../utils/format.js'

const buyable = (product) => (product.soldOut ? [] : product.options.filter((o) => o.stock > 0))

// 입어 본 옷 담기 (F-FIT-08). 담을 옷과 사이즈를 골라 한 번에 장바구니에 넣는다.
export function FittingBuyBox({ products }) {
  const [checked, setChecked] = useState(() => new Set(products.filter((p) => buyable(p).length).map((p) => p.id)))
  const [picks, setPicks] = useState(() => Object.fromEntries(products.map((p) => { // 상품 번호 → { color, optionId }
    const [only, ...others] = buyable(p)
    return [p.id, only && !others.length ? { color: only.color, optionId: only.optionId } : firstPick(p.options, [p.wearColor].filter(Boolean))] // 입어 본 색상부터
  })))
  const [message, setMessage] = useState('')
  const [adding, setAdding] = useState(false)
  const [added, setAdded] = useState(null)
  const optionOf = (p) => p.options.find((o) => o.optionId === picks[p.id].optionId)
  const chosen = products.filter((p) => checked.has(p.id))
  const total = chosen.reduce((sum, p) => sum + p.price + (optionOf(p)?.extraPrice ?? 0), 0)

  const check = (id, on) => {
    setMessage('')
    setChecked((prev) => { const next = new Set(prev); if (on) next.add(id); else next.delete(id); return next })
  }
  const handleAddToCart = async () => {
    const missing = chosen.filter((p) => !optionOf(p))
    if (missing.length) { setMessage(`${missing.map((p) => p.name).join(', ')}의 사이즈를 골라 주세요.`); return }
    setMessage('')
    setAdding(true)
    const failed = []
    for (const p of chosen) {
      const o = optionOf(p)
      try {
        await addToCart({ optionId: typeof o.optionId === 'number' ? o.optionId : undefined, quantity: 1, sample: { productId: p.id, option: o.label, extraPrice: o.extraPrice, stock: o.stock } })
      } catch (error) {
        failed.push({ id: p.id, text: `${p.name}: ${cartErrorMessage(error)}` })
      }
    }
    setAdding(false)
    setChecked(new Set(failed.map((f) => f.id))) // 이미 담긴 옷을 또 담지 않게 실패한 옷만 남긴다
    if (!failed.length) {
      setAdded(chosen.map((p) => ({ name: p.name, detail: `${optionOf(p).label} · 1개`, imageUrl: p.imageUrl })))
      return
    }
    setMessage(`담지 못한 옷이 있어요. ${failed.map((f) => f.text).join(' / ')}${failed.length < chosen.length ? ' 나머지는 담았어요.' : ''}`)
  }

  return (
    <section className="fit-buy" aria-labelledby="fit-buy-title">
      {added && <CartAddedDialog lines={added} onClose={() => setAdded(null)} />}
      <h2 id="fit-buy-title">입어 본 옷 담기</h2>
      <ul>
        {products.map((p) => {
          const off = buyable(p).length === 0
          return (
            <li key={p.id}>
              <label className="fit-buy-name">
                <input type="checkbox" disabled={off} checked={checked.has(p.id)} onChange={(e) => check(p.id, e.target.checked)} />
                <span>{p.name}<small>{off ? '품절이라 담을 수 없어요' : won(p.price + (optionOf(p)?.extraPrice ?? 0))}</small></span>
              </label>
              {!off && (
                <div role="group" aria-label={`${p.name} 옵션`} className="fit-buy-options">
                  <OptionPicker name={`fit-${p.id}`} clothes options={p.options} value={picks[p.id]}
                    onChange={(next) => { setPicks((prev) => ({ ...prev, [p.id]: next })); check(p.id, true) }} />
                </div>
              )}
            </li>
          )
        })}
      </ul>
      {message && <p className="field-error" role="alert">{message}</p>}
      <div className="fit-buy-foot">
        <p>고른 옷 {chosen.length}벌 <strong>{won(total)}</strong></p>
        <button type="button" className="btn" disabled={!chosen.length || adding} onClick={handleAddToCart}>{adding ? '담는 중…' : '장바구니 담기'}</button>
      </div>
    </section>
  )
}
