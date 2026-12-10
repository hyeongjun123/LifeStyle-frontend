import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { MyHead } from '../../components/common/MyHead.jsx'
import { adminOrders, findMember, memberStatusLabel, providerLabel, setMemberStatus } from '../../data/sampleAdminOps.js'
import { orderStatusLabel } from '../../data/sampleMyPage.js'
import { formatDate, won } from '../../utils/format.js'

// M-02 회원 상세·상태 관리 (F-ADM-08·09). 정지는 사유를 받아 기존 세션까지 끊고, 해제는 관리자가 직접 한다.
// 활성 ↔ 정지만 바꾸고 탈퇴 회원은 복구하지 않는다.
// API: GET /api/admin/members/{id} · PATCH /{id}/status { status, reason } · GET /{id}/status-history
export default function AdminMemberDetailPage() {
  const { memberId } = useParams()
  const m = findMember(memberId)
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [, setVersion] = useState(0)

  if (!m) return <div className="my-sub"><div className="empty"><h2>회원을 찾을 수 없어요</h2><Link className="btn secondary" to="/admin/members">회원 목록으로</Link></div></div>

  const orders = adminOrders().filter((o) => o.memberId === m.memberId)
  const change = (status) => {
    if (status === 'SUSPENDED' && !reason.trim()) { setError('정지 사유를 입력해 주세요. 회원이 로그인할 때 이 사유를 보여 줘요.'); return }
    if (status === 'SUSPENDED' && !window.confirm(`‘${m.nickname}’ 회원을 정지할까요? 로그인 중이면 바로 로그아웃돼요.`)) return
    const r = setMemberStatus(m.memberId, status, reason)
    if (r.error) { setError(r.error); return }
    setError(''); setReason(''); setVersion((v) => v + 1)
    setNotice(status === 'SUSPENDED' ? '회원을 정지하고 로그인 세션을 끊었어요.' : '정지를 해제했어요. 다시 로그인할 수 있어요.')
  }
  const info = [
    ['이름', m.name], ['닉네임', m.nickname], ['이메일', m.email], ['휴대전화', m.phone], ['생년월일', m.birthDate],
    ['가입 방법', `${providerLabel[m.provider]} 소셜 로그인`], ['가입일', formatDate(m.joinedAt)], ['마지막 로그인', formatDate(m.lastLoginAt)],
    ['마케팅 수신', m.marketingAgreed ? '동의' : '미동의'],
  ]

  return (
    <div className="my-sub admin-page admin-member-detail">
      <MyHead eyebrow={`Member #${m.memberId}`} title={m.nickname} tabTitle="회원 상세" desc={`${m.name} · ${m.email}`}>
        <Link className="link" to="/admin/members">← 회원 목록</Link>
      </MyHead>
      {notice && <p className="notice" role="status">{notice}</p>}

      <div className="admin-two">
        <section className="admin-section" aria-labelledby="am-info">
          <h2 id="am-info">회원 정보</h2>
          <dl className="admin-dl">{info.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          <p className="field-hint">소셜 계정의 토큰 같은 인증 정보는 보여 주지 않아요.</p>
        </section>

        <section className="admin-section" aria-labelledby="am-status">
          <h2 id="am-status">상태 <span className={`admin-badge is-${m.status}`}>{memberStatusLabel[m.status]}</span></h2>
          {m.status === 'WITHDRAWN' && <p className="muted">탈퇴한 회원이라 상태를 바꿀 수 없고, 개인정보는 복구하지 않아요.</p>}
          {m.status === 'ACTIVE' && (
            <div className="admin-status-form">
              <label className="form-label" htmlFor="am-reason">정지 사유</label>
              <textarea id="am-reason" rows={3} maxLength={200} value={reason} aria-invalid={Boolean(error)}
                placeholder="예) 같은 상품 주문·취소 반복" onChange={(e) => { setReason(e.target.value); setError('') }} />
              {error && <p className="field-error" role="alert">{error}</p>}
              <button type="button" className="btn admin-danger-btn" onClick={() => change('SUSPENDED')}>이용 정지</button>
              <p className="field-hint">정지하면 로그인 중인 세션도 바로 끊기고, 다시 로그인할 때 사유를 안내해요.</p>
            </div>
          )}
          {m.status === 'SUSPENDED' && (
            <div className="admin-status-form">
              <p>사유: {m.history.find((h) => h.to === 'SUSPENDED')?.reason}</p>
              {error && <p className="field-error" role="alert">{error}</p>}
              <button type="button" className="btn secondary" onClick={() => change('ACTIVE')}>정지 해제</button>
            </div>
          )}
          <h3 className="admin-sub-title">상태 변경 이력</h3>
          {m.history.length ? (
            <table className="admin-table admin-mini-table">
              <thead><tr><th scope="col">시각</th><th scope="col">변경</th><th scope="col">사유</th><th scope="col">처리자</th></tr></thead>
              <tbody>{m.history.map((h, i) => (
                <tr key={i}><td>{h.at}</td><td>{memberStatusLabel[h.from]} → {memberStatusLabel[h.to]}</td><td className="admin-wrap">{h.reason}</td><td>{h.actor}</td></tr>
              ))}</tbody>
            </table>
          ) : <p className="muted">변경 이력이 없어요.</p>}
        </section>
      </div>

      <section className="admin-section" aria-labelledby="am-orders">
        <h2 id="am-orders">주문 {orders.length}건</h2>
        {orders.length ? (
          <table className="admin-table admin-mini-table">
            <thead><tr><th scope="col">주문번호</th><th scope="col">주문일</th><th scope="col">상품</th><th scope="col">금액</th><th scope="col">상태</th></tr></thead>
            <tbody>{orders.map((o) => (
              <tr key={o.orderId}>
                <td><Link className="link" to={`/admin/orders/${o.orderId}`}>{o.orderId}</Link></td>
                <td>{formatDate(o.orderedAt)}</td>
                <td>{o.items[0].product.name}{o.items.length > 1 && ` 외 ${o.items.length - 1}건`}</td>
                <td>{won(o.totalAmount)}</td>
                <td>{orderStatusLabel[o.status]}</td>
              </tr>
            ))}</tbody>
          </table>
        ) : <p className="muted">주문이 없어요.</p>}
      </section>
    </div>
  )
}
