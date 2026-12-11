import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { fetchAddresses } from '../../api/addressApi.js'
import { fetchMyInfo, providerLabel } from '../../api/memberApi.js'
import { fetchOrderCounts, fetchOrders } from '../../api/orderApi.js'
import { useAuth } from '../../auth/AuthContext.jsx'
import { useCart } from '../../cart/cartStore.js'
import { LoadState } from '../../components/common/LoadState.jsx'
import { WithdrawDialog } from '../../components/my/WithdrawDialog.jsx'
import { OrderRow } from '../../components/order/OrderRow.jsx'
import { sampleAccountSummary } from '../../data/sampleAccount.js'
import { totalQuantity } from '../../data/sampleCart.js'
import {
  activeOrderStatuses, formatAddress, orderStatusFlow, orderStatusLabel, sampleAddressList, sampleMyInfo, sampleOrderCounts, sampleOrderPage,
} from '../../data/sampleMyPage.js'
import { useMemberRequest } from '../../hooks/useMemberRequest.js'
import { usePageTitle } from '../../hooks/usePageTitle.js'
import { formatDate } from '../../utils/format.js'
import { useWishState } from '../../wish/wishStore.js'

// U-02 마이페이지 (F-MYP-01·03·05·06). 남은 AI 이용 횟수만 아직 샘플 데이터.

export default function MyPage() {
  usePageTitle('마이페이지')
  const { me } = useAuth()
  const info = useMemberRequest({}, fetchMyInfo, sampleMyInfo)
  const profile = info.data
  const { source } = useCart()
  const recent = useMemberRequest({ size: 3 }, fetchOrders, sampleOrderPage)
  const counts = useMemberRequest({}, fetchOrderCounts, sampleOrderCounts).data
  const addresses = useMemberRequest({}, fetchAddresses, sampleAddressList)
  const summary = sampleAccountSummary
  const wish = useWishState()
  const cartCount = totalQuantity(useCart().items)
  const defaultAddress = addresses.data?.find((a) => a.isDefault)
  const hasActiveOrder = activeOrderStatuses.some((status) => counts?.[status] > 0)
  const [withdrawing, setWithdrawing] = useState(false)
  const saved = useLocation().state?.message

  return (
    <div className="my-page">
      {saved && <p className="notice" role="status">{saved}</p>}
      <header className="my-hero">
        <div>
          <p className="eyebrow">My Page</p>
          <h1>{profile?.nickname || me.nickname || '회원'} 님</h1>
          {profile && <p className="muted">{profile.provider && `${providerLabel[profile.provider] ?? profile.provider} 계정으로 가입 · `}{formatDate(profile.joinedAt)}</p>}
        </div>
        <p className="my-ai">AI 검색·피팅 오늘 <b>{summary.aiRemaining}회</b> 남음</p>
      </header>

      <section aria-labelledby="my-status-title" className="my-section">
        <h2 id="my-status-title" className="sr">주문 상태</h2>
        <ol className="my-status">
          {orderStatusFlow.map((status) => (
            <li key={status}>
              <Link to={`/orders?status=${status}`}>
                <strong>{counts ? counts[status] : '–'}</strong>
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
        {!recent.data ? <LoadState request={recent} loading="최근 주문을 불러오는 중이에요…" title="최근 주문을 불러오지 못했어요" />
          : recent.data.items.length === 0 ? <p className="muted">아직 주문한 상품이 없어요.</p>
            : <ul className="my-orders">{recent.data.items.map((o) => <OrderRow key={o.orderId} order={o} />)}</ul>}
      </section>

      <div className="my-grid">
        <section aria-labelledby="my-info-title" className="my-card">
          <div className="my-card-head">
            <h2 id="my-info-title">회원 정보</h2>
            <Link className="btn secondary" to="/my/edit">수정</Link>
          </div>
          {!profile ? <LoadState request={info} loading="회원 정보를 불러오는 중이에요…" title="회원 정보를 불러오지 못했어요" /> : <dl className="my-info">
            <div><dt>이름</dt><dd>{profile.name}</dd></div>
            <div><dt>닉네임</dt><dd>{profile.nickname}</dd></div>
            <div><dt>이메일</dt><dd>{profile.email}</dd></div>
            <div><dt>휴대전화</dt><dd>{profile.phone}</dd></div>
            <div><dt>생년월일</dt><dd>{profile.birthDate && formatDate(profile.birthDate)}</dd></div>
            <div><dt>마케팅 수신</dt><dd>{profile.marketingAgreed ? '동의' : '동의 안 함'}</dd></div>
            <div><dt>연동 계정</dt><dd>{providerLabel[profile.provider] ?? '없음'}</dd></div>
          </dl>}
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
                <p className="muted">{formatAddress(defaultAddress)}</p>
                <p className="muted">등록된 배송지 {addresses.data.length}곳</p>
              </div>
            ) : addresses.loading ? <p className="muted">배송지를 불러오는 중이에요…</p>
              : addresses.data ? <p className="muted">등록된 배송지가 없어요.</p>
                : <p className="muted">배송지를 불러오지 못했어요. <button type="button" className="link" onClick={addresses.retry}>다시 시도</button></p>}
          </section>

          <section aria-label="바로가기" className="my-card my-shortcuts">
            <Link to="/wishlist"><span>찜 목록</span><strong>{wish.status === 'ready' ? wish.ids.size : '–'}</strong></Link>
            <Link to="/cart"><span>장바구니</span><strong>{cartCount}</strong></Link>
          </section>
        </div>
      </div>

      <div className="my-withdraw">
        <button type="button" className="link" disabled={!profile} onClick={() => setWithdrawing(true)}>회원 탈퇴</button>
        {withdrawing && (hasActiveOrder ? (
          <p role="status" className="muted">
            진행 중인 주문(주문 완료·배송 준비·배송 중)이 있어 지금은 탈퇴할 수 없어요. 주문이 배송 완료되거나 취소된 뒤 다시 시도해 주세요.
          </p>
        ) : <WithdrawDialog nickname={profile.nickname} sample={source === 'sample'} onClose={() => setWithdrawing(false)} />)}
      </div>
    </div>
  )
}
