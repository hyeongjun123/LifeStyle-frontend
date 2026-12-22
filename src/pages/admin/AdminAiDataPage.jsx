import { useState } from 'react'
import { ServerNotReady } from '../../components/admin/ServerNotReady.jsx'
import { MyHead } from '../../components/common/MyHead.jsx'
import {
  canRetry, embeddingTargets, jobTypeLabel, productName, retryJob, runBulkEmbedding, syncJobs, syncStatusLabel, vectorState,
} from '../../data/sampleAdminOps.js'

// M-05 AI 데이터 관리 (F-DAT-05 일괄 임베딩 · 07 동기화 오류 재처리 · 08 벡터 재구축은 추가 기능).
// 일괄 임베딩은 서버가 켜질 때 자동으로 돌지 않고 관리자가 실행한다. 최신 벡터가 있는 상품은 건너뛴다.
// API: POST /api/admin/vectors/bulk · GET /api/admin/vectors/sync-status · POST /{vectorSyncId}/retry · POST /rebuild
// 서버에 아직 이 API들이 없어서, 실제 로그인이면 예시 화면으로만 보여 주고 실행은 막는다(ServerNotReady). 샘플 로그인은 샘플로 동작한다
const apis = ['POST /api/admin/vectors/bulk', 'GET /api/admin/vectors/sync-status', 'POST /api/admin/vectors/{id}/retry', 'POST /api/admin/vectors/rebuild']
const filters = [['', '전체'], ['OPEN', '미처리'], ['FAILED', '실패']]

export default function AdminAiDataPage() {
  const [, setVersion] = useState(0)
  const [running, setRunning] = useState(false)
  const [notice, setNotice] = useState({ text: '', error: false })
  const [filter, setFilter] = useState('OPEN')
  const [rebuild, setRebuild] = useState('idle') // idle → running → done

  const targets = embeddingTargets()
  const states = targets.map((p) => vectorState(p.productId))
  const summary = [
    ['임베딩 대상 상품', targets.length, '판매 중·품절 상품'],
    ['최신 벡터', states.filter((s) => s === 'DONE').length, 'AI 검색에 쓰이는 중'],
    ['대기·처리 중', states.filter((s) => s === 'PENDING' || s === 'PROCESSING').length, '자동 재시도 예정 포함'],
    ['없음·실패', states.filter((s) => s === 'NONE' || s === 'FAILED').length, '일괄 임베딩이나 재처리가 필요'],
  ]
  const jobs = [...syncJobs].sort((a, b) => b.vectorSyncId - a.vectorSyncId).filter((j) =>
    !filter || (filter === 'OPEN' ? j.status !== 'DONE' : j.status === filter))

  const handleBulk = () => {
    setRunning(true)
    setTimeout(() => { // 화면 확인용 지연. 실제로는 서버가 일정 단위로 나눠 처리한다.
      const r = runBulkEmbedding()
      setRunning(false)
      setNotice({ text: `일괄 임베딩을 마쳤어요. 새로 만든 벡터 ${r.success}개, 이미 최신이라 건너뛴 상품 ${r.skipped}개, 실패 ${r.failed}개.`, error: false })
      setVersion((v) => v + 1)
    }, 1500)
  }
  const retry = (j) => {
    const r = retryJob(j.vectorSyncId)
    setNotice(r.error ? { text: r.error, error: true } : { text: `‘${productName(j.productId)}’ 작업을 최신 상품 정보로 다시 처리했어요.`, error: false })
    setVersion((v) => v + 1)
  }
  const handleStartRebuild = () => {
    if (!window.confirm('모든 상품의 벡터를 새로 만들까요? 만드는 동안에는 지금 벡터로 계속 검색해요.')) return
    setRebuild('running')
    setTimeout(() => setRebuild('done'), 2000)
  }

  return (
    <div className="my-sub admin-page">
      <MyHead eyebrow="AI Data" title="AI 데이터 관리" desc="AI 검색이 읽는 상품 벡터를 만들고, 동기화에 실패한 작업을 다시 처리해요." />
      <ServerNotReady apis={apis}>
      {notice.text && <p className={`notice${notice.error ? ' notice-error' : ''}`} role={notice.error ? 'alert' : 'status'}>{notice.text}</p>}

      <div className="admin-cards">
        {summary.map(([label, value, hint]) => (
          <div key={label} className="admin-card"><p className="admin-card-label">{label}</p><p className="admin-card-value">{value}<span>개</span></p><p className="muted">{hint}</p></div>
        ))}
      </div>

      <section className="admin-section" aria-labelledby="ad-bulk">
        <h2 id="ad-bulk">기존 상품 일괄 임베딩</h2>
        <p className="muted">최신 벡터가 없는 상품만 골라 만들어요. 다시 실행해도 중복으로 저장되지 않아요. 임베딩 호출 비용은 AI 이용 기록에 남아요.</p>
        <div className="admin-order-actions">
          <button type="button" className="btn" disabled={running} onClick={handleBulk}>{running ? '만드는 중…' : '일괄 임베딩 실행'}</button>
          {running && <span className="ai-spinner" aria-hidden="true" />}
        </div>
      </section>

      <section className="admin-section" aria-labelledby="ad-jobs">
        <div className="admin-section-head">
          <h2 id="ad-jobs">동기화 작업</h2>
          <div className="chip-row" role="group" aria-label="작업 상태">
            {filters.map(([v, label]) => <button key={label} type="button" className="chip" aria-pressed={filter === v} onClick={() => setFilter(v)}>{label}</button>)}
          </div>
        </div>
        <p className="muted">상품을 등록·수정·삭제하면 작업이 생겨요. 실패하면 1분·5분·15분 뒤 자동으로 최대 3번 다시 하고, 그래도 안 되면 여기서 직접 다시 처리해요.</p>
        {jobs.length ? (
          <table className="admin-table admin-mini-table">
            <thead><tr><th scope="col">작업</th><th scope="col">상품</th><th scope="col">종류</th><th scope="col">상태</th><th scope="col">재시도</th><th scope="col">오류</th><th scope="col">마지막 처리</th><th scope="col"><span className="sr">재처리</span></th></tr></thead>
            <tbody>{jobs.map((j) => (
              <tr key={j.vectorSyncId}>
                <td>#{j.vectorSyncId}</td><td>{productName(j.productId)}</td><td>{jobTypeLabel[j.jobType]}</td>
                <td><span className={`admin-badge is-${j.status}`}>{syncStatusLabel[j.status]}</span></td>
                <td>{j.retryCount}/3</td><td className="admin-error-cell">{j.error || '-'}</td><td>{j.updatedAt}</td>
                <td>{canRetry(j) ? <button type="button" className="link" onClick={() => retry(j)}>다시 처리</button> : j.status === 'PENDING' ? <span className="muted">자동 재시도 대기</span> : null}</td>
              </tr>
            ))}</tbody>
          </table>
        ) : <p className="muted">해당하는 작업이 없어요.</p>}
      </section>

      <section className="admin-section admin-optional" aria-labelledby="ad-rebuild">
        <h2 id="ad-rebuild">벡터 재구축 <span className="admin-badge">추가 기능</span></h2>
        <p className="muted">임베딩 모델을 바꿨거나 벡터가 어긋났을 때 새 벡터를 따로 만들고, 검증한 뒤 검색 대상을 바꿔요. 실패하면 지금 벡터로 계속 검색해요.</p>
        <div className="admin-order-actions">
          <button type="button" className="btn secondary" disabled={rebuild === 'running'} onClick={handleStartRebuild}>{rebuild === 'running' ? '재구축 중…' : '벡터 재구축'}</button>
          {rebuild === 'done' && <p className="muted" role="status">새 벡터 {targets.length}개를 만들고 검증한 뒤 검색 대상을 바꿨어요 (샘플).</p>}
        </div>
      </section>
      </ServerNotReady>
    </div>
  )
}
