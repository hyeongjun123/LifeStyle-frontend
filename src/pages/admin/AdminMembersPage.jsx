import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { fetchAdminMemberCounts, fetchAdminMembers } from '../../api/adminMemberApi.js'
import { Empty } from '../../components/common/Empty.jsx'
import { LoadState } from '../../components/common/LoadState.jsx'
import { MyHead } from '../../components/common/MyHead.jsx'
import { Pager } from '../../components/common/Pager.jsx'
import { memberStatusLabel, providerLabel, sampleAdminMemberCounts, sampleAdminMembers } from '../../data/sampleAdminOps.js'
import { useMemberRequest } from '../../hooks/useMemberRequest.js'
import { formatDate } from '../../utils/format.js'
import { pageOf } from '../../utils/pageOf.js'

// M-02 회원 관리 목록 (F-ADM-08). 이메일·이름·닉네임·상태로 찾는다. 소셜 토큰 같은 비밀정보는 보이지 않는다.
// API: GET /api/admin/members?keyword&status&page
const statuses = Object.keys(memberStatusLabel)

export default function AdminMembersPage() {
  const [params, setParams] = useSearchParams()
  const status = statuses.includes(params.get('status')) ? params.get('status') : ''
  const keyword = params.get('keyword') ?? ''
  const page = pageOf(params)
  const members = useMemberRequest({ status, keyword, page }, fetchAdminMembers, sampleAdminMembers)
  const counts = useMemberRequest({ keyword }, fetchAdminMemberCounts, sampleAdminMemberCounts).data // 지금 검색어에서 상태별 개수
  const [draft, setDraft] = useState(keyword)
  const update = (changes) => {
    const next = new URLSearchParams(params)
    next.delete('page') // 조건이 바뀌면 1페이지부터
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)))
    setParams(next, { replace: true })
  }
  const pageLink = (n) => { const next = new URLSearchParams(params); next.set('page', n); return { search: `?${next}` } }

  return (
    <div className="my-sub admin-page">
      <MyHead eyebrow="Members" title="회원 관리" desc="회원을 찾아 정보와 상태를 확인하고, 필요하면 이용을 정지해요." />
      <div className="admin-filters">
        <div className="chip-row" role="group" aria-label="회원 상태">
          <button type="button" className="chip" aria-pressed={!status} onClick={() => update({ status: '' })}>전체 {counts && <span className="chip-count">{Object.values(counts).reduce((sum, n) => sum + n, 0)}</span>}</button>
          {statuses.map((s) => (
            <button key={s} type="button" className="chip" aria-pressed={status === s} onClick={() => update({ status: s })}>
              {memberStatusLabel[s]} {counts && <span className="chip-count">{counts[s]}</span>}
            </button>
          ))}
        </div>
        <form className="admin-search" role="search" onSubmit={(e) => { e.preventDefault(); update({ keyword: draft.trim() }) }}>
          <input type="search" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="번호·이메일·이름·닉네임" aria-label="검색어" />
          <button type="submit" className="btn secondary">검색</button>
        </form>
      </div>
      {!members.data ? (
        <LoadState request={members} loading="회원을 불러오는 중이에요…" title="회원을 불러오지 못했어요" desc={members.error?.status === 400 ? '검색 조건을 확인해 주세요.' : undefined} />
      ) : members.data.items.length === 0 ? (
        <Empty title="조건에 맞는 회원이 없어요" desc="상태나 검색어를 바꿔 보세요." />
      ) : (
        <div aria-busy={members.loading}>
          <table className="admin-table">
            <thead><tr><th scope="col">번호</th><th scope="col">닉네임 · 이름</th><th scope="col">이메일</th><th scope="col">가입</th><th scope="col">가입일</th><th scope="col">마지막 로그인</th><th scope="col">상태</th></tr></thead>
            <tbody>
              {members.data.items.map((m) => (
                <tr key={m.memberId} className={m.status === 'WITHDRAWN' ? 'is-deleted' : ''}>
                  <td>{m.memberId}</td>
                  <td>
                    <Link className="admin-product-name" to={`/admin/members/${m.memberId}`}>{m.nickname}</Link>
                    {m.name && <span className="muted"> · {m.name}</span>}
                    {m.role === 'ADMIN' && <> <span className="admin-badge">관리자</span></>}
                  </td>
                  <td>{m.email ?? '-'}</td>
                  <td>{providerLabel[m.provider] ?? '-'}</td>
                  <td>{formatDate(m.joinedAt)}</td>
                  <td>{m.lastLoginAt ? formatDate(m.lastLoginAt) : '-'}</td>
                  <td><span className={`admin-badge is-${m.status}`}>{memberStatusLabel[m.status]}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
          <Pager page={page} totalPages={members.data.totalPages} label="회원 목록 페이지" linkTo={pageLink} />
        </div>
      )}
    </div>
  )
}
