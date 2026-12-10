import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { MyHead } from '../../components/common/MyHead.jsx'
import { adminMembers, memberStatusLabel, providerLabel } from '../../data/sampleAdminOps.js'
import { formatDate } from '../../utils/format.js'

// M-02 회원 관리 목록 (F-ADM-08). 이메일·이름·닉네임·상태로 찾는다. 소셜 토큰 같은 비밀정보는 보이지 않는다.
// API: GET /api/admin/members?keyword&status&page
const statuses = ['ACTIVE', 'SUSPENDED', 'WITHDRAWN']

export default function AdminMembersPage() {
  const [params, setParams] = useSearchParams()
  const status = params.get('status') ?? ''
  const keyword = params.get('keyword') ?? ''
  const [draft, setDraft] = useState(keyword)
  const update = (changes) => {
    const next = new URLSearchParams(params)
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)))
    setParams(next, { replace: true })
  }
  const q = keyword.trim().toLowerCase()
  const items = adminMembers.filter((m) => (!status || m.status === status) &&
    (!q || [m.email, m.name, m.nickname].some((v) => v.toLowerCase().includes(q))))

  return (
    <div className="my-sub admin-page">
      <MyHead eyebrow="Members" title="회원 관리" desc="회원을 찾아 정보와 상태를 확인하고, 필요하면 이용을 정지해요." />
      <div className="admin-filters">
        <div className="chip-row" role="group" aria-label="회원 상태">
          <button type="button" className="chip" aria-pressed={!status} onClick={() => update({ status: '' })}>전체 <span className="chip-count">{adminMembers.length}</span></button>
          {statuses.map((s) => (
            <button key={s} type="button" className="chip" aria-pressed={status === s} onClick={() => update({ status: s })}>
              {memberStatusLabel[s]} <span className="chip-count">{adminMembers.filter((m) => m.status === s).length}</span>
            </button>
          ))}
        </div>
        <form className="admin-search" role="search" onSubmit={(e) => { e.preventDefault(); update({ keyword: draft.trim() }) }}>
          <input type="search" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="이메일·이름·닉네임" aria-label="검색어" />
          <button type="submit" className="btn secondary">검색</button>
        </form>
      </div>
      {items.length === 0 ? (
        <div className="empty"><h2>조건에 맞는 회원이 없어요</h2><p className="muted">상태나 검색어를 바꿔 보세요.</p></div>
      ) : (
        <table className="admin-table">
          <thead><tr><th scope="col">번호</th><th scope="col">닉네임 · 이름</th><th scope="col">이메일</th><th scope="col">가입</th><th scope="col">가입일</th><th scope="col">마지막 로그인</th><th scope="col">상태</th></tr></thead>
          <tbody>
            {items.map((m) => (
              <tr key={m.memberId} className={m.status === 'WITHDRAWN' ? 'is-deleted' : ''}>
                <td>{m.memberId}</td>
                <td><Link className="admin-product-name" to={`/admin/members/${m.memberId}`}>{m.nickname}</Link><span className="muted"> · {m.name}</span></td>
                <td>{m.email}</td>
                <td>{providerLabel[m.provider]}</td>
                <td>{formatDate(m.joinedAt)}</td>
                <td>{formatDate(m.lastLoginAt)}</td>
                <td><span className={`admin-badge is-${m.status}`}>{memberStatusLabel[m.status]}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
