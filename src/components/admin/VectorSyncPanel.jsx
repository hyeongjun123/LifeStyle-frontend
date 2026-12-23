import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchVectorStatus, registerMissingVectors, retryVector } from '../../api/adminVectorApi.js'
import { jobTypeLabel, syncStatusLabel } from '../../data/sampleAdminOps.js'
import { useAdminAction } from '../../hooks/useAdminAction.js'
import { useRequest } from '../../hooks/useRequest.js'
import { LoadState } from '../common/LoadState.jsx'
import { Pager } from '../common/Pager.jsx'
import { ActionNotice } from './ActionNotice.jsx'

// 실제 로그인용 AI 데이터 관리 (F-DAT-05·07). 샘플 로그인은 AdminAiDataPage의 샘플 화면을 쓴다.
// 벡터는 서버가 뒤에서 1분에 최대 60개씩 만든다. 대기가 남아 있으면 10초마다 숫자를 새로 불러온다
const PER_MINUTE = 60
const REFRESH_MS = 10_000
const filters = ['FAILED', 'PENDING', 'DONE']
const noSample = () => null

export function VectorSyncPanel() {
  const [status, setStatus] = useState('FAILED')
  const [page, setPage] = useState(1)
  const [tick, setTick] = useState(0)
  const [sending, setSending] = useState(false)
  const { version, notice, run } = useAdminAction()
  const request = useRequest({ status, page, version, tick }, fetchVectorStatus, noSample)
  const { data } = request
  const pending = data?.counts.PENDING ?? 0

  useEffect(() => {
    if (!pending || request.loading) return
    const timer = setTimeout(() => setTick((n) => n + 1), REFRESH_MS)
    return () => clearTimeout(timer)
  }, [pending, request.loading, tick])

  if (!data) return <LoadState request={request} loading="벡터 상태를 불러오는 중이에요…" title="벡터 상태를 불러오지 못했어요" />

  const { counts, items, totalPages } = data
  const summary = [
    ['최신 벡터', counts.DONE, 'AI 검색에 나와요'],
    ['대기 중', pending, pending ? `약 ${Math.ceil(pending / PER_MINUTE)}분 남았어요` : '처리할 상품이 없어요'],
    ['실패', counts.FAILED, counts.FAILED ? '아래에서 이유를 볼 수 있어요' : '실패한 상품이 없어요'],
    ['등록 안 됨', counts.NONE, counts.NONE ? '일괄 임베딩을 실행해 주세요' : '모두 등록했어요'],
  ]
  const handleBulk = async () => {
    setSending(true)
    const ok = await run(registerMissingVectors, (r) => (r.queued
      ? `상품 ${r.queued}개의 벡터를 만들기 시작했어요. 약 ${Math.ceil(r.queued / PER_MINUTE)}분 걸리고, 이 화면을 닫아도 계속돼요.${r.alreadySaved ? ` 이미 최신인 ${r.alreadySaved}개는 그대로 뒀어요.` : ''}`
      : `새로 만들 벡터가 없어요. 이미 최신인 ${r.alreadySaved}개를 확인했어요.`))
    setSending(false)
    if (ok) { setStatus('PENDING'); setPage(1) }
  }
  const handleRetry = (j) => run(() => retryVector(j.productId), `‘${j.productName}’ 상품을 대기에 넣었어요. 곧 다시 처리해요.`)

  return (
    <>
      <ActionNotice notice={notice} />

      <div className="admin-cards">
        {summary.map(([label, value, hint]) => (
          <div key={label} className="admin-card"><p className="admin-card-label">{label}</p><p className="admin-card-value">{value}<span>개</span></p><p className="muted">{hint}</p></div>
        ))}
      </div>

      <section className="admin-section" aria-labelledby="ad-bulk">
        <h2 id="ad-bulk">기존 상품 일괄 임베딩</h2>
        <p className="muted">아직 등록 안 된 상품의 벡터를 한꺼번에 만들어요. 이미 최신인 상품은 건너뛰어서 여러 번 눌러도 괜찮아요. 새로 등록하거나 고친 상품은 자동으로 처리돼요.</p>
        <div className="admin-order-actions">
          <button type="button" className="btn" disabled={sending || !counts.NONE} onClick={handleBulk}>
            {sending ? '등록하는 중…' : counts.NONE ? '일괄 임베딩 실행' : '모두 등록했어요'}
          </button>
        </div>
      </section>

      <section className="admin-section" aria-labelledby="ad-jobs" aria-busy={request.loading}>
        <div className="admin-section-head">
          <h2 id="ad-jobs">상품별 상태</h2>
          <div className="chip-row" role="group" aria-label="벡터 상태">
            {filters.map((s) => (
              <button key={s} type="button" className="chip" aria-pressed={status === s} onClick={() => { setStatus(s); setPage(1) }}>
                {syncStatusLabel[s]} {counts[s]}
              </button>
            ))}
          </div>
        </div>
        <p className="muted">실패하면 간격을 늘려 가며 최대 5번 자동으로 다시 하고, 그래도 안 되면 여기서 직접 다시 처리해요.</p>
        {items.length ? (
          <>
            <table className="admin-table admin-mini-table">
              <thead><tr><th scope="col">상품</th><th scope="col">종류</th><th scope="col">상태</th><th scope="col">실패</th><th scope="col">오류</th><th scope="col">마지막 처리</th><th scope="col"><span className="sr">다시 처리</span></th></tr></thead>
              <tbody>{items.map((j) => (
                <tr key={j.productId}>
                  <td className="admin-wrap"><Link className="link" to={`/products/${j.productId}`}>{j.productName}</Link></td><td>{jobTypeLabel[j.type] ?? j.type}</td>
                  <td><span className={`admin-badge is-${j.status}`}>{syncStatusLabel[j.status] ?? j.status}</span></td>
                  <td>{j.retryCount}회</td><td className="admin-error-cell" title={j.errorDetail ?? undefined}>{j.error || '-'}</td><td>{j.updatedAt}</td>
                  <td>{j.status === 'FAILED' && (
                    <>
                      <button type="button" className="link" onClick={() => handleRetry(j)}>다시 처리</button>
                      {j.nextRetryAt && <p className="muted">{j.nextRetryAt.slice(5)} 자동 재시도</p>}
                    </>
                  )}</td>
                </tr>
              ))}</tbody>
            </table>
            <Pager page={page} totalPages={totalPages} label="상품별 상태 페이지" onSelect={setPage} />
          </>
        ) : <p className="muted">해당하는 상품이 없어요.</p>}
      </section>
    </>
  )
}
