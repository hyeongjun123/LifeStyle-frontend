import { Link, useParams } from 'react-router-dom'
import { fetchOrder } from '../../api/orderApi.js'
import { useCart } from '../../cart/cartStore.js'
import { Empty } from '../../components/common/Empty.jsx'
import { findSampleOrder, formatAddress, paymentMethods } from '../../data/sampleMyPage.js'
import { usePageTitle } from '../../hooks/usePageTitle.js'
import { useRequest } from '../../hooks/useRequest.js'
import { won } from '../../utils/format.js'

// S-06 주문 완료 (F-ORD-04). 주문 번호·결제 금액·주문 완료 상태를 보여 준다. 본인 주문만(타인 403).
// API: GET /api/orders/{orderId}
const noSample = () => null
const payName = (code) => `${paymentMethods.find((m) => m.code === code)?.label ?? '모의 결제'} (모의 결제)`

export default function OrderCompletePage() {
  usePageTitle('주문 완료')
  const { orderId } = useParams()
  const { source } = useCart()
  if (source === 'none') return null
  if (source === 'sample') {
    const order = findSampleOrder(orderId)
    return <OrderComplete order={order && { ...order, itemNames: order.items.map((i) => i.product.name) }} detail />
  }
  return <ServerOrderComplete orderId={orderId} />
}

function ServerOrderComplete({ orderId }) {
  const { data, error, offline, loading, retry } = useRequest({ orderId }, fetchOrder, noSample)
  if (loading) return <div className="cart-page"><p className="muted" role="status">주문을 확인하는 중이에요…</p></div>
  if (offline || (error && ![400, 403, 404].includes(error.status))) {
    return (
      <div className="cart-page">
        <Empty title="주문을 불러오지 못했어요" desc="결제는 끝났을 수 있어요. 잠시 후 다시 확인해 주세요.">
          <button type="button" className="btn secondary" onClick={retry}>다시 시도</button>
        </Empty>
      </div>
    )
  }
  return <OrderComplete order={data && { ...data, paymentMethod: payName(data.paymentMethod) }} />
}

// detail: 주문 상세로 가는 버튼. 주문 상세 화면이 아직 샘플이라 실제 주문에는 보이지 않는다 (연결하면 항상 보이게 한다)
function OrderComplete({ order, detail }) {
  if (!order) {
    return (
      <div className="cart-page">
        <Empty title="주문을 찾을 수 없어요" desc="본인 주문만 볼 수 있어요.">
          <Link className="btn secondary" to="/orders">주문 내역으로</Link>
        </Empty>
      </div>
    )
  }

  const [first, ...rest] = order.itemNames
  return (
    <div className="cart-page complete-page">
      <section className="complete-card" aria-labelledby="complete-title">
        <span className="complete-mark" aria-hidden="true">✓</span>
        <p className="eyebrow">Order Complete</p>
        <h1 id="complete-title">주문이 완료됐어요</h1>
        <p className="muted">주문번호 <strong className="complete-no">{order.orderId}</strong></p>

        <dl className="my-info complete-info">
          <div><dt>주문 상품</dt><dd>{rest.length ? `${first} 외 ${rest.length}건` : first}</dd></div>
          <div><dt>결제 수단</dt><dd>{order.paymentMethod}</dd></div>
          <div><dt>받는 분</dt><dd>{order.shipping.recipient} · {order.shipping.phone}</dd></div>
          <div><dt>배송지</dt><dd>{formatAddress(order.shipping)}</dd></div>
          {order.shipping.request && <div><dt>요청사항</dt><dd>{order.shipping.request}</dd></div>}
          <div className="my-info-total"><dt>결제 금액</dt><dd>{won(order.totalAmount)}</dd></div>
        </dl>

        {detail && <p className="muted complete-note">배송 준비가 시작되기 전까지는 주문 상세에서 취소할 수 있어요.</p>}
        <div className="actions complete-actions">
          <Link className={`btn${detail ? ' secondary' : ''}`} to="/list/all">쇼핑 계속하기</Link>
          {detail && <Link className="btn" to={`/orders/${order.orderId}`}>주문 상세 보기</Link>}
        </div>
      </section>
    </div>
  )
}
