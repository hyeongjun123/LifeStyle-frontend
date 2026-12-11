import { useState } from 'react'
import { addToCart, cartErrorMessage } from '../../cart/cartStore.js'
import { CartAddedDialog } from '../cart/CartAddedDialog.jsx'
import { won } from '../../utils/format.js'

const buyable = (product) => (product.soldOut ? [] : product.options.filter((o) => o.stock > 0))

// 입어 본 옷 담기 (F-FIT-08). 담을 옷과 사이즈를 골라 한 번에 장바구니에 넣는다.
export function FittingBuyBox({ products }) {
  const [checked, setChecked] = useState(() => new Set(products.filter((p) => buyable(p).length).map((p) => p.id)))
  const [sizes, setSizes] = useState(() => Object.fromEntries(products.filter((p) => buyable(p).length === 1).map((p) => [p.id, buyable(p)[0].optionId])))
  const [message, setMessage] = useState('')
  const [adding, setAdding] = useState(false)
  const [added, setAdded] = useState(null)
  const optionOf = (p) => p.options.find((o) => o.optionId === sizes[p.id])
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
        await addToCart({ quantity: 1, sample: { productId: p.id, option: o.label, extraPrice: o.extraPrice, stock: o.stock } })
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
                <div className="size-grid" role="radiogroup" aria-label={`${p.name} 사이즈`}>
                  {p.options.map((o) => (
                    <label key={o.optionId} className={`option-chip${o.stock === 0 ? ' is-out' : ''}`}>
                      <input type="radio" name={`fit-size-${p.id}`} className="sr" disabled={o.stock === 0} checked={sizes[p.id] === o.optionId}
                        onChange={() => { setSizes((prev) => ({ ...prev, [p.id]: o.optionId })); check(p.id, true) }} />
                      <span>{o.size}</span>
                      {o.stock === 0 && <span className="option-state">품절</span>}
                    </label>
                  ))}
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
