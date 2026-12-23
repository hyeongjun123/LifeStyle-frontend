import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { isBuyable } from '../../cart/cartStore.js'
import { totalQuantity, unitPrice } from '../../data/sampleCart.js'
import { deliveryRequests, formatAddress, paymentMethods } from '../../data/sampleMyPage.js'
import { productPath } from '../../data/sampleProducts.js'
import { checkoutFailure, validateCheckout } from '../../utils/checkoutRules.js'
import { won } from '../../utils/format.js'
import { AddressSearch } from '../common/AddressSearch.jsx'

const blankAddress = { recipient: '', phone: '', postalCode: '', address: '', detailAddress: '' }

/**
 * 주문서 입력과 결제 버튼. 실제 주문과 샘플 주문이 같이 쓴다.
 * order는 { lines, amount, addresses }, onPay는 결제하고 화면을 옮기는 함수 (실패하면 오류를 던진다)
 */
export function CheckoutForm({ order, buyNow, onPay }) {
  const { lines, amount, addresses } = order
  const defaultAddress = addresses.find((a) => a.isDefault) ?? addresses[0]
  const [mode, setMode] = useState(addresses.length ? 'saved' : 'direct')
  const [selectedId, setSelectedId] = useState(defaultAddress?.addressId)
  const [direct, setDirect] = useState(blankAddress)
  const [saveAddress, setSaveAddress] = useState(false)
  const [setDefault, setSetDefault] = useState(false)
  const [requestChoice, setRequestChoice] = useState('')
  const [requestText, setRequestText] = useState('')
  const [payment, setPayment] = useState('')
  const [errors, setErrors] = useState({})
  const [failure, setFailure] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const sending = useRef(false) // 화면이 다시 그려지기 전에 또 눌러도 한 번만 보낸다

  const count = totalQuantity(lines)
  const selected = addresses.find((a) => a.addressId === selectedId)
  const blocked = !lines.every(isBuyable)
  const setField = (key) => (e) => setDirect((d) => ({ ...d, [key]: e.target.value }))
  const clear = (key) => setErrors((x) => ({ ...x, [key]: undefined }))

  const handleFound = (found) => {
    setDirect((d) => ({ ...d, ...found }))
    setErrors((x) => ({ ...x, postalCode: undefined, address: undefined }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (blocked || sending.current) return
    const found = validateCheckout({ mode, selected, direct, requestChoice, requestText, payment })
    setErrors(found)
    const first = Object.keys(found)[0]
    if (first) { document.getElementById(`co-${first}`)?.focus(); return }

    setFailure('')
    sending.current = true
    setSubmitting(true)
    const request = requestChoice === 'CUSTOM' ? requestText.trim() : requestChoice
    const saving = mode === 'direct' && saveAddress
    try {
      await onPay({ shipping: { ...(mode === 'saved' ? selected : direct), request }, paymentMethod: payment, saveAddress: saving, setDefault: saving && setDefault })
    } catch (error) {
      const result = checkoutFailure(error, lines)
      setErrors(result.errors)
      setFailure(result.failure)
      sending.current = false
      setSubmitting(false)
      window.scrollTo({ top: 0 })
    }
  }

  const input = (key, label, props = {}) => (
    <div className={`form-field${errors[key] ? ' has-error' : ''}`}>
      <label htmlFor={`co-${key}`}>{label}</label>
      <input id={`co-${key}`} value={direct[key]} onChange={(e) => { setField(key)(e); clear(key) }}
        aria-invalid={Boolean(errors[key])} aria-describedby={errors[key] ? `co-${key}-error` : undefined} {...props} />
      {errors[key] && <p id={`co-${key}-error`} className="field-error">{errors[key]}</p>}
    </div>
  )

  return (
    <form className="cart-page" onSubmit={handleSubmit} noValidate>
      <header className="cart-head">
        <p className="eyebrow">Checkout</p>
        <h1>주문서</h1>
        <p className="muted">배송지와 결제 수단을 확인하고 결제해 주세요.</p>
      </header>

      {blocked && (
        <p className="notice notice-error" role="alert">
          지금 살 수 없는 상품이 있어요. {buyNow ? '상품 화면에서 옵션이나 수량을 다시 골라 주세요.' : '장바구니에서 빼거나 수량을 줄인 뒤 다시 주문해 주세요.'}
        </p>
      )}
      {failure && <p className="notice notice-error" role="alert">{failure}</p>}

      <div className="cart-layout">
        <div className="checkout-main">
          <section className="co-section" aria-labelledby="co-items-title">
            <div className="co-section-head">
              <h2 id="co-items-title">주문 상품 <span className="muted">{count}개</span></h2>
              {buyNow
                ? <Link className="link" to={productPath(lines[0].product)}>상품으로 돌아가기</Link>
                : <Link className="link" to="/cart">장바구니에서 수정</Link>}
            </div>
            <ul className="cancel-items co-items">
              {lines.map((i) => (
                <li key={i.optionId ?? i.cartItemId}>
                  <img src={i.product.imageUrl} alt="" width="56" height="56" />
                  <span>{i.product.name}<span className="muted"> · {i.option} · {i.quantity}개</span>
                    {!isBuyable(i) && <span className="field-error"> {i.blockedLabel || `재고 ${i.stock}개 남음`}</span>}</span>
                  <span>{won(unitPrice(i) * i.quantity)}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="co-section" aria-labelledby="co-ship-title">
            <div className="co-section-head">
              <h2 id="co-ship-title">배송 정보</h2>
              <div className="segmented" role="group" aria-label="배송지 입력 방식">
                <button type="button" aria-pressed={mode === 'saved'} disabled={!addresses.length}
                  onClick={() => setMode('saved')}>저장된 배송지</button>
                <button type="button" aria-pressed={mode === 'direct'} onClick={() => setMode('direct')}>직접 입력</button>
              </div>
            </div>

            {mode === 'saved' ? (
              <fieldset className="address-pick" aria-describedby={errors.saved ? 'co-saved-error' : undefined}>
                <legend className="sr">저장된 배송지</legend>
                {addresses.map((a, idx) => (
                  <label key={a.addressId} className="pick-card">
                    <input id={idx === 0 ? 'co-saved' : undefined} type="radio" name="address" checked={selectedId === a.addressId}
                      onChange={() => { setSelectedId(a.addressId); clear('saved') }} />
                    <span>
                      <strong>{a.isDefault && <span className="tag-default">기본</span>} {a.label}</strong>
                      <span className="pick-sub">{a.recipient} · {a.phone}</span>
                      <span className="muted pick-sub">{formatAddress(a)}</span>
                    </span>
                  </label>
                ))}
                {errors.saved && <p id="co-saved-error" className="field-error">{errors.saved}</p>}
                <Link className="link co-manage" to="/my/addresses">배송지 관리</Link>
              </fieldset>
            ) : (
              <div className="co-direct">
                <div className="form-row">
                  {input('recipient', '받는 분', { autoComplete: 'name' })}
                  {input('phone', '연락처', { type: 'tel', autoComplete: 'tel', placeholder: '010-1234-5678' })}
                </div>
                <div className="form-row form-row--postal">
                  {input('postalCode', '우편번호', { inputMode: 'numeric', autoComplete: 'postal-code', maxLength: 5 })}
                  <AddressSearch onSelect={handleFound} detailId="co-detailAddress" />
                  {input('address', '주소', { autoComplete: 'address-line1' })}
                </div>
                {input('detailAddress', '상세 주소 (선택)', { autoComplete: 'address-line2', placeholder: '동·호수 등' })}
                <label className="check-field">
                  <input type="checkbox" checked={saveAddress} onChange={(e) => { setSaveAddress(e.target.checked); if (!e.target.checked) setSetDefault(false) }} />
                  <span>이 주소를 배송지 목록에 저장</span>
                </label>
                <label className="check-field check-field--sub">
                  <input type="checkbox" checked={setDefault} disabled={!saveAddress} onChange={(e) => setSetDefault(e.target.checked)} />
                  <span>기본 배송지로 지정</span>
                </label>
              </div>
            )}

            <div className={`form-field co-request${errors.request ? ' has-error' : ''}`}>
              <label htmlFor="co-requestChoice">배송 요청사항 <span className="muted">(선택)</span></label>
              <select id="co-requestChoice" value={requestChoice} onChange={(e) => { setRequestChoice(e.target.value); clear('request') }}>
                <option value="">선택 안 함</option>
                {deliveryRequests.map((r) => <option key={r} value={r}>{r}</option>)}
                <option value="CUSTOM">직접 입력</option>
              </select>
              {requestChoice === 'CUSTOM' && (
                <input id="co-request" value={requestText} maxLength={100} placeholder="요청사항을 적어 주세요 (100자 이내)"
                  aria-label="배송 요청사항 직접 입력" aria-invalid={Boolean(errors.request)}
                  onChange={(e) => { setRequestText(e.target.value); clear('request') }} />
              )}
              {errors.request && <p className="field-error">{errors.request}</p>}
            </div>
          </section>

          <section className="co-section" aria-labelledby="co-pay-title">
            <div className="co-section-head"><h2 id="co-pay-title">결제 수단</h2></div>
            <fieldset className="pay-grid" aria-describedby={errors.payment ? 'co-payment-error' : 'co-pay-note'}>
              <legend className="sr">결제 수단</legend>
              {paymentMethods.map((m, idx) => (
                <label key={m.code} className="pay-option">
                  <input id={idx === 0 ? 'co-payment' : undefined} type="radio" name="payment" value={m.code}
                    checked={payment === m.code} onChange={() => { setPayment(m.code); clear('payment') }} />
                  <span>{m.label}</span>
                </label>
              ))}
            </fieldset>
            {errors.payment && <p id="co-payment-error" className="field-error">{errors.payment}</p>}
            <p id="co-pay-note" className="muted co-note">모의 결제예요. 카드 번호 같은 금융 정보를 받지 않고, 실제로 돈이 나가지 않아요.</p>
          </section>
        </div>

        <aside className="cart-summary" aria-labelledby="co-summary-title">
          <h2 id="co-summary-title">결제 금액</h2>
          <dl>
            <div><dt>상품 금액</dt><dd>{won(amount)}</dd></div>
            <div><dt>배송비</dt><dd>무료</dd></div>
            <div className="cart-total"><dt>총 결제 금액</dt><dd>{won(amount)}</dd></div>
          </dl>
          <button type="submit" className="btn cart-order" disabled={submitting || blocked}>
            {submitting ? '결제하는 중…' : blocked ? '살 수 없는 상품이 있어요' : `${amount.toLocaleString('ko-KR')}원 결제하기 (${count}개)`}
          </button>
          <p className="muted cart-note">{buyNow ? '바로 구매는 장바구니에 담긴 상품을 바꾸지 않아요.' : '결제하면 주문이 완료되고, 산 상품은 장바구니에서 빠져요.'}</p>
        </aside>
      </div>
    </form>
  )
}
