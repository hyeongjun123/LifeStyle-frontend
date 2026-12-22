import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { fetchProduct } from '../../api/productApi.js'
import { addToCart, cartErrorMessage, useCart } from '../../cart/cartStore.js'
import { CartAddedDialog } from '../cart/CartAddedDialog.jsx'
import { QuantityInput } from '../common/QuantityInput.jsx'
import { getSampleDetail } from '../../data/sampleProductDetail.js'
import { won } from '../../utils/format.js'
import { quantityLimitMessage } from '../../utils/quantity.js'

// 장바구니 담기·바로 구매 전에 옵션과 수량을 확인한다. 고를 옵션이 하나면 선택을 생략한다.
// 샘플 로그인은 샘플 상세, 실제 로그인은 서버 상세(GET /api/products/{id})에서 옵션·재고를 읽는다
export function AiOptionDialog({ target, onClose }) {
  const sample = useCart().source === 'sample'
  const [loaded, setLoaded] = useState(() => (sample ? { detail: getSampleDetail(target.product.id) } : null))
  useEffect(() => {
    if (sample) return undefined
    let alive = true
    fetchProduct(target.product.id)
      .then((detail) => alive && setLoaded({ detail: { ...detail, imageUrl: detail.images[0] ?? target.product.imageUrl } }))
      .catch(() => alive && setLoaded({ error: true }))
    return () => { alive = false }
  }, [sample, target.product.id, target.product.imageUrl])
  if (!loaded?.detail) return <LoadingDialog failed={Boolean(loaded?.error)} onClose={onClose} />
  return <OptionForm target={target} detail={loaded.detail} sample={sample} onClose={onClose} />
}

function LoadingDialog({ failed, onClose }) {
  const ref = useRef(null)
  useEffect(() => { ref.current?.showModal() }, [])
  return (
    <dialog ref={ref} className="ai-dialog" aria-label="상품 옵션" onClose={onClose}>
      {failed
        ? <p className="field-error" role="alert">상품 정보를 불러오지 못했어요. 잠시 뒤 다시 시도해 주세요.</p>
        : <p className="muted" role="status">상품 옵션을 불러오는 중이에요…</p>}
      <div className="actions"><button type="button" className="btn secondary" onClick={() => ref.current.close()}>닫기</button></div>
    </dialog>
  )
}

function OptionForm({ target, detail, sample, onClose }) {
  const ref = useRef(null)
  const navigate = useNavigate()
  const available = detail.options.filter((o) => o.stock > 0)
  const clothes = detail.category === 'clothes'
  const [optionId, setOptionId] = useState(available.length === 1 ? available[0].optionId : '')
  const [quantity, setQuantity] = useState(1)
  const [message, setMessage] = useState('')
  const [adding, setAdding] = useState(false)
  const [added, setAdded] = useState(null)
  const option = detail.options.find((o) => o.optionId === optionId)

  useEffect(() => { ref.current?.showModal() }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!option) { setMessage(clothes ? '사이즈를 골라 주세요.' : '옵션을 골라 주세요.'); return }
    const sampleLine = sample ? { productId: detail.id, option: option.label, extraPrice: option.extraPrice, stock: option.stock } : null
    if (target.mode === 'buy') { navigate('/checkout', { state: { direct: [{ ...sampleLine, optionId: option.optionId, quantity }] } }); return }
    setMessage('')
    setAdding(true)
    try {
      await addToCart(sample ? { quantity, sample: sampleLine } : { optionId: option.optionId, quantity })
      setAdded([{ name: detail.name, detail: `${option.label} · ${quantity}개`, imageUrl: detail.imageUrl }])
    } catch (error) {
      setMessage(cartErrorMessage(error))
      setAdding(false)
    }
  }

  if (added) return <CartAddedDialog lines={added} onClose={onClose} />
  return (
    <dialog ref={ref} className="ai-dialog" aria-labelledby="ai-dialog-title" onClose={onClose}>
      <form onSubmit={handleSubmit}>
        <h2 id="ai-dialog-title">{target.mode === 'buy' ? '바로 구매' : '장바구니 담기'}</h2>
        <div className="ai-dialog-product">
          <img src={detail.imageUrl} alt="" />
          <div><p className="product-type">{detail.type}</p><p className="ai-dialog-name">{detail.name}</p></div>
        </div>
        {available.length > 1 ? (
          <fieldset className="pd-option-set">
            <legend>{clothes ? '사이즈' : '옵션'}</legend>
            <div className={clothes ? 'size-grid' : 'option-list'}>
              {detail.options.map((o) => (
                <label key={o.optionId} className={`option-chip${o.stock === 0 ? ' is-out' : ''}`}>
                  <input type="radio" name="ai-option" className="sr" value={o.optionId} disabled={o.stock === 0}
                    checked={optionId === o.optionId} onChange={() => { setOptionId(o.optionId); setQuantity(1); setMessage('') }} />
                  <span>{clothes ? o.size : o.label}</span>
                  {o.extraPrice > 0 && <span className="option-extra">+{won(o.extraPrice)}</span>}
                  {o.stock === 0 ? <span className="option-state">품절</span> : o.stock <= 3 && <span className="option-state low">{o.stock}개 남음</span>}
                </label>
              ))}
            </div>
          </fieldset>
        ) : option ? (
          <p className="pd-row"><span className="muted">옵션</span> {option.label}</p>
        ) : (
          <p className="field-error" role="alert">지금 살 수 있는 옵션이 없어요. 상품 상세에서 확인해 주세요.</p>
        )}
        <div className="pd-row pd-qty">
          <span className="muted">수량</span>
          <QuantityInput value={quantity} stock={option?.stock} onChange={(n) => { setMessage(''); setQuantity(n) }}
            onExceed={() => setMessage(quantityLimitMessage(option?.stock))} />
        </div>
        <p className="ai-dialog-total">
          <span>합계</span><strong>{won((detail.price + (option?.extraPrice ?? 0)) * quantity)}</strong>
        </p>
        {message && <p className="field-error" role="alert">{message}</p>}
        <div className="actions">
          <button type="button" className="btn secondary" onClick={() => ref.current.close()}>취소</button>
          <button type="submit" className="btn" disabled={adding || !option}>{target.mode === 'buy' ? '주문서로' : '담기'}</button>
        </div>
      </form>
    </dialog>
  )
}
