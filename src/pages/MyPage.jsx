import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import { sampleAccountSummary } from '../data/sampleAccount.js'
import {
  activeOrderStatuses, orderStatusFlow, orderStatusLabel,
  sampleAddresses, sampleOrders, sampleProfile,
} from '../data/sampleMyPage.js'
import { won } from '../utils/format.js'

// U-02 마이페이지 (F-MYP-01·03·05·06). API 연결 전까지 샘플 데이터.
const providerName = { KAKAO: '카카오', GOOGLE: '구글' }
const formatDate = (iso) => iso.replaceAll('-', '. ')

function OrderRow({ order }) {
  const [first, ...rest] = order.items
  const title = rest.length ? `${first.product.name} 외 ${rest.length}건` : first.product.name
  return (
    <li className="my-order">
      <img src={first.product.imageUrl} alt="" width="72" height="72" loading="lazy" />
      <div className="my-order-main">
        <p className="my-order-meta">{formatDate(order.orderedAt)} · 주문번호 {order.orderId}</p>
        <Link className="my-order-title" to={`/orders/${order.orderId}`}>{title}</Link>
        <p className="my-order-price">{won(order.totalAmount)}</p>
      </div>
      <div className="my-order-side">
        <span className={`order-status order-status--${order.status.toLowerCase()}`}>{orderStatusLabel[order.status]}</span>
        {order.status === 'ORDERED' && <Link className="btn secondary" to={`/orders/${order.orderId}/cancel`}>주문 취소</Link>}
        {order.status === 'DELIVERED' && <Link className="btn secondary" to={`/orders/${order.orderId}`}>리뷰 쓰기</Link>}
      </div>
    </li>
  )
}

export default function MyPage() {
  const { me } = useAuth()
  const profile = { ...sampleProfile, nickname: me.nickname || sampleProfile.nickname }
  const orders = sampleOrders
  const addresses = sampleAddresses
  const summary = sampleAccountSummary
  const defaultAddress = addresses.find((a) => a.isDefault)
  const countBy = (status) => orders.filter((o) => o.status === status).length
  const hasActiveOrder = orders.some((o) => activeOrderStatuses.includes(o.status))
  const [withdrawNotice, setWithdrawNotice] = useState(false)

  return (
    <div className="my-page">
      <header className="my-hero">
        <div>
          <p className="eyebrow">My Page</p>
          <h1>{profile.nickname} 님</h1>
          <p className="muted">{providerName[profile.provider]} 계정으로 가입 · {formatDate(profile.joinedAt)}</p>
        </div>
        <p className="my-ai">AI 검색·피팅 오늘 <b>{summary.aiRemaining}회</b> 남음</p>
      </header>

      <section aria-labelledby="my-status-title" className="my-section">
        <h2 id="my-status-title" className="sr">주문 상태</h2>
        <ol className="my-status">
          {orderStatusFlow.map((status) => (
            <li key={status}>
              <Link to={`/orders?status=${status}`}>
                <strong>{countBy(status)}</strong>
                <span>{orderStatusLabel[status]}</span>
              </Link>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="my-orders-title" className="my-section">
        <div className="section-head">
          <h2 id="my-orders-title" className="section-title">최근 주문</h2>
          <Link className="more" to="/orders">전체 주문 보기 →</Link>
        </div>
        <ul className="my-orders">
          {orders.slice(0, 3).map((o) => <OrderRow key={o.orderId} order={o} />)}
        </ul>
      </section>

      <div className="my-grid">
        <section aria-labelledby="my-info-title" className="my-card">
          <div className="my-card-head">
            <h2 id="my-info-title">회원 정보</h2>
            <Link className="btn secondary" to="/my/edit">수정</Link>
          </div>
          <dl className="my-info">
            <div><dt>이름</dt><dd>{profile.name}</dd></div>
            <div><dt>닉네임</dt><dd>{profile.nickname}</dd></div>
            <div><dt>이메일</dt><dd>{profile.email}</dd></div>
            <div><dt>휴대전화</dt><dd>{profile.phone}</dd></div>
            <div><dt>생년월일</dt><dd>{formatDate(profile.birthDate)}</dd></div>
            <div><dt>마케팅 수신</dt><dd>{profile.marketingAgreed ? '동의' : '동의 안 함'}</dd></div>
            <div><dt>연동 계정</dt><dd>{providerName[profile.provider]}</dd></div>
          </dl>
        </section>

        <div className="my-side">
          <section aria-labelledby="my-address-title" className="my-card">
            <div className="my-card-head">
              <h2 id="my-address-title">배송지</h2>
              <Link className="btn secondary" to="/my/addresses">관리</Link>
            </div>
            {defaultAddress ? (
              <div className="my-address">
                <p><span className="tag-default">기본</span> {defaultAddress.label} · {defaultAddress.recipient}</p>
                <p className="muted">{defaultAddress.address}</p>
                <p className="muted">등록된 배송지 {addresses.length}곳</p>
              </div>
            ) : <p className="muted">등록된 배송지가 없어요.</p>}
          </section>

          <section aria-label="바로가기" className="my-card my-shortcuts">
            <Link to="/wishlist"><span>찜 목록</span><strong>{summary.wishCount}</strong></Link>
            <Link to="/cart"><span>장바구니</span><strong>{summary.cartCount}</strong></Link>
          </section>
        </div>
      </div>

      <div className="my-withdraw">
        <button type="button" className="link" onClick={() => setWithdrawNotice(true)}>회원 탈퇴</button>
        {withdrawNotice && (
          <p role="status" className="muted">
            {hasActiveOrder
              ? '진행 중인 주문(주문 완료·배송 준비·배송 중)이 있어 지금은 탈퇴할 수 없어요. 주문이 배송 완료되거나 취소된 뒤 다시 시도해 주세요.'
              : '회원 탈퇴는 준비 중인 기능이에요.'}
          </p>
        )}
      </div>
    </div>
  )
}
