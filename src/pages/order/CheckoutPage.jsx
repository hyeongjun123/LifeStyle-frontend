import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useCart } from '../../cart/cartStore.js'
import { Empty } from '../../components/common/Empty.jsx'
import { removeSampleItems, totalQuantity, unitPrice } from '../../data/sampleCart.js'
import { deliveryRequests, paymentMethods, placeSampleOrder, sampleAddresses } from '../../data/sampleMyPage.js'
import { findSample, productPath } from '../../data/sampleProducts.js'
import { usePageTitle } from '../../hooks/usePageTitle.js'
import { won } from '../../utils/format.js'

// S-05 주문서 (F-ORD-01 주문서 · F-ORD-02 배송 정보 · F-ORD-03 모의 결제 · F-MYP-07 배송지 저장).
// 장바구니 선택 구매(path CART)와 상품 상세 바로 구매(path DIRECT)가 같은 화면을 쓴다.
// 결제 성공 → S-06 주문 완료, 실패 → 이 화면에서 이유를 안내한다.
// API: POST /api/orders/preview (단가·재고 확인, requestId 발급) → POST /api/orders
const blankAddress = { recipient: '', phone: '', postalCode: '', address: '', detailAddress: '' }
const PHONE = /^0\d{1,2}-?\d{3,4}-?\d{4}$/

function validate({ mode, selected, direct, requestChoice, requestText, payment }) {
  const e = {}
  if (mode === 'saved' && !selected) e.saved = '배송지를 골라 주세요.'
  if (mode === 'direct') {
    if (!direct.recipient.trim()) e.recipient = '받는 분을 입력해 주세요.'
    if (!direct.phone.trim()) e.phone = '연락처를 입력해 주세요.'
    else if (!PHONE.test(direct.phone)) e.phone = '연락처 형식을 확인해 주세요. 예) 010-1234-5678'
    if (!direct.address.trim()) e.address = '주소를 입력해 주세요.'
  }
  if (requestChoice === 'CUSTOM' && !requestText.trim()) e.request = '요청사항을 입력하거나 다른 항목을 골라 주세요.'
  if (!payment) e.payment = '결제 수단을 골라 주세요.'
  return e
}

export default function CheckoutPage() {
  usePageTitle('주문서')
  const navigate = useNavigate()
  const { state } = useLocation()
  const cart = useCart()
  // 장바구니 선택 구매(CART)는 장바구니 항목 ID, 바로 구매(DIRECT)는 상품·옵션·수량을 넘겨받는다
  const buyNow = state?.direct
  const ids = state?.cartItemIds ?? []
  const lines = buyNow
    ? buyNow.map((d, idx) => ({ cartItemId: `direct-${idx}`, product: findSample(d.productId), option: d.option,
        extraPrice: d.extraPrice, quantity: d.quantity, stock: d.stock, soldOut: false }))
    : cart.items.filter((i) => ids.includes(i.cartItemId))

  // 실제 장바구니의 상품은 샘플 주문으로 결제하지 않는다. 결제 API(POST /api/orders)를 연결하면 지운다.
  const payBlocked = !buyNow && cart.source === 'server'

  const defaultAddress = sampleAddresses.find((a) => a.isDefault) ?? sampleAddresses[0]
  const [mode, setMode] = useState(sampleAddresses.length ? 'saved' : 'direct')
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

  if (!buyNow && cart.status === 'loading') return <div className="cart-page"><p className="muted" role="status">주문할 상품을 불러오는 중이에요…</p></div>
  if (lines.length === 0) {
    return (
      <div className="cart-page">
        <header className="cart-head"><p className="eyebrow">Checkout</p><h1>주문서</h1></header>
        <Empty title="주문할 상품이 없어요" desc="장바구니에서 주문할 상품을 골라 주세요.">
          <Link className="btn" to="/cart">장바구니로</Link>
        </Empty>
      </div>
    )
  }

  const amount = lines.reduce((sum, i) => sum + unitPrice(i) * i.quantity, 0)
  const count = totalQuantity(lines)
  const selected = sampleAddresses.find((a) => a.addressId === selectedId)
  const setField = (key) => (e) => setDirect((d) => ({ ...d, [key]: e.target.value }))
  const clear = (key) => setErrors((x) => ({ ...x, [key]: undefined }))

  const handleSubmit = (e) => {
    e.preventDefault()
    if (payBlocked) return
    const found = validate({ mode, selected, direct, requestChoice, requestText, payment })
    setErrors(found)
    const first = Object.keys(found)[0]
    if (first) { document.getElementById(`co-${first}`)?.focus(); return }

    // 서버도 최신 가격·재고를 다시 확인한다. 화면에서 먼저 막을 수 있는 경우만 미리 안내.
    const problem = lines.find((i) => i.soldOut || i.quantity > i.stock)
    if (problem) {
      setFailure(`‘${problem.product.name}’의 재고가 부족해 결제하지 못했어요. 장바구니에서 수량을 바꿔 주세요.`)
      return
    }
    setFailure('')
    setSubmitting(true) // 중복 결제 방지 (서버는 requestId로 같은 요청을 한 번만 처리)
    const request = requestChoice === 'CUSTOM' ? requestText.trim() : requestChoice
    const shipping = mode === 'saved'
      ? { recipient: selected.recipient, phone: selected.phone, address: selected.address, request }
      : { ...direct, request }
    // TODO: POST /api/orders 연결 (path: CART, saveAddress, setDefault)
    const orderId = placeSampleOrder({
      lines, shipping, paymentMethod: payment,
      saveAddress: mode === 'direct' && saveAddress, setDefault: mode === 'direct' && saveAddress && setDefault,
    })
    navigate(`/orders/${orderId}/complete`, { replace: true })
    if (!buyNow) removeSampleItems(lines.map((i) => i.cartItemId)) // 장바구니 경로만 산 항목을 장바구니에서 삭제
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

      {payBlocked && <p className="notice">장바구니는 실제 서버와 연결됐지만 결제는 아직 준비 중이에요. 담은 상품은 그대로 남아 있어요.</p>}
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
                <li key={i.cartItemId}>
                  <img src={i.product.imageUrl} alt="" width="56" height="56" />
                  <span>{i.product.name}<span className="muted"> · {i.option} · {i.quantity}개</span></span>
                  <span>{won(unitPrice(i) * i.quantity)}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="co-section" aria-labelledby="co-ship-title">
            <div className="co-section-head">
              <h2 id="co-ship-title">배송 정보</h2>
              <div className="segmented" role="group" aria-label="배송지 입력 방식">
                <button type="button" aria-pressed={mode === 'saved'} disabled={!sampleAddresses.length}
                  onClick={() => setMode('saved')}>저장된 배송지</button>
                <button type="button" aria-pressed={mode === 'direct'} onClick={() => setMode('direct')}>직접 입력</button>
              </div>
            </div>

            {mode === 'saved' ? (
              <fieldset className="address-pick" aria-describedby={errors.saved ? 'co-saved-error' : undefined}>
                <legend className="sr">저장된 배송지</legend>
                {sampleAddresses.map((a, idx) => (
                  <label key={a.addressId} className="pick-card">
                    <input id={idx === 0 ? 'co-saved' : undefined} type="radio" name="address" checked={selectedId === a.addressId}
                      onChange={() => { setSelectedId(a.addressId); clear('saved') }} />
                    <span>
                      <strong>{a.isDefault && <span className="tag-default">기본</span>} {a.label}</strong>
                      <span className="pick-sub">{a.recipient} · {a.phone}</span>
                      <span className="muted pick-sub">{a.address}</span>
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
                  {input('postalCode', '우편번호 (선택)', { inputMode: 'numeric', autoComplete: 'postal-code', maxLength: 5 })}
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
          <button type="submit" className="btn cart-order" disabled={submitting || payBlocked}>
            {payBlocked ? '결제는 준비 중이에요' : `${amount.toLocaleString('ko-KR')}원 결제하기 (${count}개)`}
          </button>
          <p className="muted cart-note">{buyNow ? '바로 구매는 장바구니에 담긴 상품을 바꾸지 않아요.' : '결제하면 주문이 완료되고, 산 상품은 장바구니에서 빠져요.'}</p>
        </aside>
      </div>
    </form>
  )
}
