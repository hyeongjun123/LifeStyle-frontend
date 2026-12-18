import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { createOrder, previewOrder } from '../../api/orderApi.js'
import { cartErrorMessage, findOptionId, refreshCart, useCart } from '../../cart/cartStore.js'
import { Empty } from '../../components/common/Empty.jsx'
import { CheckoutForm } from '../../components/order/CheckoutForm.jsx'
import { removeSampleItems, unitPrice } from '../../data/sampleCart.js'
import { placeSampleOrder, sampleAddressList } from '../../data/sampleMyPage.js'
import { findSample } from '../../data/sampleProducts.js'
import { usePageTitle } from '../../hooks/usePageTitle.js'
import { useRequest } from '../../hooks/useRequest.js'

// S-05 주문서 (F-ORD-01 주문서 · F-ORD-02 배송 정보 · F-ORD-03 모의 결제 · F-MYP-07 배송지 저장).
// 장바구니 선택 구매(path CART)와 상품 상세 바로 구매(path DIRECT)가 같은 화면을 쓴다.
// 결제 성공 → S-06 주문 완료, 실패 → 이 화면에서 이유를 안내한다.
// API: POST /api/orders/preview (단가·재고 확인, requestId 발급) → POST /api/orders
// 넘겨받는 값(state): 장바구니는 { cartItemIds, items: [{ optionId, quantity }] }, 바로 구매는 { direct: [{ optionId, quantity, 샘플 상품 정보 }] }
export default function CheckoutPage() {
  usePageTitle('주문서')
  const { state } = useLocation()
  const { source } = useCart()
  if (source === 'none') return <Loading />
  if (source === 'sample') return <SampleCheckout direct={state?.direct} cartItemIds={state?.cartItemIds ?? []} />
  const items = state?.direct ?? state?.items ?? []
  return items.length ? <ServerCheckout path={state.direct ? 'DIRECT' : 'CART'} items={items} /> : <NothingToOrder />
}

const Loading = () => <div className="cart-page"><p className="muted" role="status">주문서를 불러오는 중이에요…</p></div>

function NothingToOrder({ title = '주문할 상품이 없어요', desc = '장바구니에서 주문할 상품을 골라 주세요.', children }) {
  return (
    <div className="cart-page">
      <header className="cart-head"><p className="eyebrow">Checkout</p><h1>주문서</h1></header>
      <Empty title={title} desc={desc}>
        <div className="actions" style={{ justifyContent: 'center' }}>{children}<Link className="btn" to="/cart">장바구니로</Link></div>
      </Empty>
    </div>
  )
}

// AI 검색에서 바로 구매한 상품은 샘플이라 실제 옵션 번호를 먼저 찾는다
async function loadPreview({ path, items }, options) {
  const wanted = await Promise.all(items.map(async (i) => ({ optionId: i.optionId ?? await findOptionId(i), quantity: i.quantity })))
  return { ...await previewOrder({ path, items: wanted }, options), items: wanted }
}
const noSample = () => null

function ServerCheckout({ path, items }) {
  const navigate = useNavigate()
  const { data, error, offline, loading, retry } = useRequest({ path, items }, loadPreview, noSample)
  const [updated, setUpdated] = useState(null) // 가격이 바뀌어 다시 받은 주문서
  const order = updated ?? data

  if (loading) return <Loading />
  if (error?.code === 'CART_ITEM_NOT_FOUND') return <NothingToOrder desc="이미 주문했거나 장바구니에서 뺀 상품이에요." />
  if (error || offline) {
    return (
      <NothingToOrder title="주문서를 불러오지 못했어요" desc={error ? cartErrorMessage(error) : '서버에 연결할 수 없어요. 잠시 후 다시 시도해 주세요.'}>
        <button type="button" className="btn secondary" onClick={retry}>다시 시도</button>
      </NothingToOrder>
    )
  }
  const handlePay = async (form) => {
    let orderId
    try {
      orderId = await createOrder({ ...form, requestId: order.requestId, path, items: order.items, amount: order.amount })
    } catch (failed) {
      // 주문서를 연 뒤 가격이 바뀌었으면 새 금액을 받아 온다. 입력한 배송지와 결제 수단은 그대로 둔다
      if (failed.code === 'PRICE_CHANGED') await loadPreview({ path, items: order.items }).then(setUpdated, () => {})
      throw failed // 안내 문구는 CheckoutForm이 보여 준다
    }
    navigate(`/orders/${orderId}/complete`, { replace: true })
    refreshCart() // 산 상품은 서버가 장바구니에서 뺀다 (바로 구매는 그대로)
  }
  return <CheckoutForm order={order} buyNow={path === 'DIRECT'} onPay={handlePay} />
}

// 개발용 샘플 로그인이거나 백엔드가 꺼져 있을 때
function SampleCheckout({ direct, cartItemIds }) {
  const navigate = useNavigate()
  const { items } = useCart()
  const lines = direct
    ? direct.map((d, idx) => ({ ...d, cartItemId: `direct-${idx}`, product: findSample(d.productId), soldOut: false })).filter((l) => l.product)
    : items.filter((i) => cartItemIds.includes(i.cartItemId))
  if (lines.length === 0) return <NothingToOrder />

  const handlePay = (form) => {
    const orderId = placeSampleOrder({ ...form, lines })
    navigate(`/orders/${orderId}/complete`, { replace: true })
    if (!direct) removeSampleItems(cartItemIds)
  }
  const amount = lines.reduce((sum, i) => sum + unitPrice(i) * i.quantity, 0)
  return <CheckoutForm order={{ lines, amount, addresses: sampleAddressList() }} buyNow={Boolean(direct)} onPay={handlePay} />
}
