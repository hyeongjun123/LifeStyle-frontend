import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { cartErrorMessage, changeQuantity, isBuyable, refreshCart, removeFromCart, useCart } from '../../cart/cartStore.js'
import { QuantityStepper } from '../../components/cart/QuantityStepper.jsx'
import { Empty } from '../../components/common/Empty.jsx'
import { totalQuantity, unitPrice } from '../../data/sampleCart.js'
import { productPath } from '../../data/sampleProducts.js'
import { usePageTitle } from '../../hooks/usePageTitle.js'
import { won } from '../../utils/format.js'
import { particle } from '../../utils/particle.js'

// S-04 장바구니 (F-CRT-02 조회 · 03 수량 변경 · 04 삭제 · 05 구매 상품 선택·금액 확인).
// 품절·판매 중지·재고 부족 항목은 표시하되 고를 수 없다 (재고 부족은 수량을 줄이면 고를 수 있다). 합계는 현재 단가 × 수량, 배송비는 의류·가구 모두 0원.
// API: cartStore가 GET·PATCH·DELETE /api/cart를 부른다.
// 주문하기 → S-05 주문서 (금액은 주문할 때 서버가 다시 확인한다).
export default function CartPage() {
  usePageTitle('장바구니')
  const navigate = useNavigate()
  const { status, offline, items } = useCart()
  const [failure, setFailure] = useState('')
  const [removing, setRemoving] = useState(false)
  useEffect(() => { refreshCart() }, []) // 담아 둔 뒤 바뀐 가격·재고를 다시 확인한다
  const buyable = items.filter(isBuyable)
  // 처음에는 살 수 있는 항목을 모두 고른 상태. 빠진 항목만 기억한다.
  const [unchecked, setUnchecked] = useState(() => new Set())
  const selected = buyable.filter((i) => !unchecked.has(i.cartItemId))
  const allChecked = buyable.length > 0 && selected.length === buyable.length
  const soldOutIds = items.filter((i) => i.soldOut).map((i) => i.cartItemId)

  const toggle = (id) => setUnchecked((prev) => {
    const next = new Set(prev)
    if (next.has(id)) next.delete(id); else next.add(id)
    return next
  })
  const handleToggleAll = () => setUnchecked(allChecked ? new Set(buyable.map((i) => i.cartItemId)) : new Set())
  const remove = async (ids, what) => {
    if (!ids.length || removing) return
    if (!window.confirm(`${what}${particle(what, '을/를')} 장바구니에서 삭제할까요?`)) return
    setFailure('')
    setRemoving(true)
    try { await removeFromCart(ids) } catch (error) { setFailure(`삭제하지 못했어요. ${cartErrorMessage(error)}`) }
    setRemoving(false)
  }
  const handleQuantity = async (i, quantity) => {
    setFailure('')
    try { await changeQuantity(i.cartItemId, quantity) } catch (error) { setFailure(`‘${i.product.name}’ 수량을 바꾸지 못했어요. ${cartErrorMessage(error)}`) }
  }

  const amount = selected.reduce((sum, i) => sum + unitPrice(i) * i.quantity, 0)
  const handleOrder = () => navigate('/checkout', {
    state: { cartItemIds: selected.map((i) => i.cartItemId), items: selected.map((i) => ({ optionId: i.optionId, quantity: i.quantity })) },
  })

  if (status !== 'ready') {
    return (
      <div className="cart-page">
        <header className="cart-head"><p className="eyebrow">Cart</p><h1>장바구니</h1></header>
        {status === 'loading' ? <p className="muted" role="status">장바구니를 불러오는 중이에요…</p> : (
          <Empty title="장바구니를 불러오지 못했어요" desc="잠시 후 다시 시도해 주세요.">
            <button type="button" className="btn secondary" onClick={refreshCart}>다시 시도</button>
          </Empty>
        )}
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className="cart-page">
        <header className="cart-head"><p className="eyebrow">Cart</p><h1>장바구니</h1></header>
        <Empty title="장바구니가 비어 있어요" desc="마음에 드는 옷과 가구를 담아 보세요.">
          <div className="actions" style={{ justifyContent: 'center' }}>
            <Link className="btn" to="/list/all">상품 보러 가기</Link>
            <Link className="btn secondary" to="/wishlist">찜 목록 보기</Link>
          </div>
        </Empty>
      </div>
    )
  }

  return (
    <div className="cart-page">
      <header className="cart-head">
        <p className="eyebrow">Cart</p>
        <h1>장바구니</h1>
        <p className="muted">담은 상품 총 {totalQuantity(items)}개 · 의류와 가구 모두 무료 배송이에요.</p>
      </header>
      {offline && <p className="notice">백엔드가 꺼져 있어서 샘플 장바구니를 보여 드려요. (개발할 때만 보이는 안내)</p>}
      {failure && <p className="notice notice-error" role="alert">{failure}</p>}

      <div className="cart-layout">
        <section aria-label="담은 상품">
          <div className="cart-toolbar">
            <label className="check-inline">
              <input type="checkbox" checked={allChecked} disabled={!buyable.length} onChange={handleToggleAll} />
              <span>전체 선택 ({selected.length}/{buyable.length})</span>
            </label>
            <div className="cart-toolbar-actions">
              <button type="button" className="link" disabled={!selected.length || removing}
                onClick={() => remove(selected.map((i) => i.cartItemId), `선택한 상품 ${selected.length}개`)}>선택 삭제</button>
              {soldOutIds.length > 0 && (
                <button type="button" className="link" disabled={removing} onClick={() => remove(soldOutIds, `살 수 없는 상품 ${soldOutIds.length}개`)}>살 수 없는 상품 삭제</button>
              )}
            </div>
          </div>

          <ul className="cart-items">
            {items.map((i) => {
              const can = isBuyable(i)
              const checked = can && !unchecked.has(i.cartItemId)
              return (
                <li key={i.cartItemId} className={`cart-item${i.soldOut ? ' is-sold-out' : ''}`}>
                  <input type="checkbox" className="cart-check" checked={checked} disabled={!can}
                    aria-label={!can ? `${i.product.name} (${i.blockedLabel || '재고 부족'}, 고를 수 없음)` : `${i.product.name} 고르기`}
                    onChange={() => toggle(i.cartItemId)} />
                  <Link to={productPath(i.product)} className="cart-thumb">
                    <img src={i.product.imageUrl} alt={i.product.name} width="104" height="104" />
                    {i.soldOut && <span className="sold-out">{i.blockedLabel}</span>}
                  </Link>
                  <div className="cart-info">
                    <p className="product-type">{i.product.type}</p>
                    <Link className="cart-name" to={productPath(i.product)}>{i.product.name}</Link>
                    <p className="muted cart-option">
                      {i.option}{i.extraPrice > 0 && ` (+${won(i.extraPrice)})`}
                    </p>
                    {i.soldOut
                      ? <p className="cart-warn">{i.blockedLabel === '품절' ? '품절된 상품이에요. 삭제하거나 다른 옵션으로 다시 담아 주세요.' : '지금은 판매하지 않는 상품이에요. 장바구니에서 삭제해 주세요.'}</p>
                      : !can ? (
                        <p className="cart-warn">재고가 {i.stock}개만 남았어요.{' '}
                          <button type="button" className="link" onClick={() => handleQuantity(i, i.stock)}>{i.stock}개로 줄이기</button></p>
                      ) : i.stock <= 3 && <p className="cart-low">재고 {i.stock}개 남음</p>}
                  </div>
                  <div className="cart-qty">
                    {i.soldOut ? <span className="muted">수량 {i.quantity}</span>
                      : <QuantityStepper item={i} onChange={(q) => handleQuantity(i, q)} />}
                  </div>
                  <p className="cart-price">
                    <strong>{won(unitPrice(i) * i.quantity)}</strong>
                    {i.quantity > 1 && <span className="muted">{won(unitPrice(i))} × {i.quantity}</span>}
                  </p>
                  <button type="button" className="cart-remove" disabled={removing} aria-label={`${i.product.name} 삭제`}
                    onClick={() => remove([i.cartItemId], `‘${i.product.name}’`)}>×</button>
                </li>
              )
            })}
          </ul>
          <Link className="back-link" to="/list/all">← 쇼핑 계속하기</Link>
        </section>

        <aside className="cart-summary" aria-labelledby="cart-summary-title">
          <h2 id="cart-summary-title">주문 예상 금액</h2>
          <dl>
            <div><dt>선택한 상품</dt><dd>{totalQuantity(selected)}개</dd></div>
            <div><dt>상품 금액</dt><dd>{won(amount)}</dd></div>
            <div><dt>배송비</dt><dd>무료</dd></div>
            <div className="cart-total"><dt>결제 예정 금액</dt><dd>{won(amount)}</dd></div>
          </dl>
          <button type="button" className="btn cart-order" disabled={!selected.length} onClick={handleOrder}>
            {selected.length ? `${amount.toLocaleString('ko-KR')}원 결제하기 (${totalQuantity(selected)}개)` : '주문할 상품을 골라 주세요'}
          </button>
          <p className="muted cart-note">결제는 실제로 이뤄지지 않는 모의 결제예요. 주문할 때 가격과 재고를 한 번 더 확인해요.</p>
        </aside>
      </div>
    </div>
  )
}
