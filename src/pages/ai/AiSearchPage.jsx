import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { AiCard } from '../../components/ai/AiCard.jsx'
import { AiOptionDialog } from '../../components/ai/AiOptionDialog.jsx'
import { cachedServerSearch, searchAiServer } from '../../api/aiApi.js'
import { useCart } from '../../cart/cartStore.js'
import { AI_DAILY_LIMIT, aiExamples, cachedSearch, searchAi } from '../../data/sampleAi.js'
import { useAiRemaining } from '../../hooks/useAiRemaining.js'
import { usePageTitle } from '../../hooks/usePageTitle.js'
import { useWish } from '../../hooks/useWish.js'

// S-03 AI 상품 검색 (F-AIS-01 입력 · 10 결과 · 11 결과 없음 · 12 오류 · 13 정렬, F-COM-04 이용 한도).
// 회원 전용(라우트에서 확인). 문장은 주소(?q=)에 담아 상세에서 돌아와도 같은 결과를 보여 준다.
// 정렬은 이미 받은 추천 목록만 다시 줄 세우고 AI를 다시 부르지 않는다.
// 실제 로그인은 POST /api/ai/recommendations(api/aiApi.js), 샘플 로그인은 샘플 엔진(data/sampleAi.js)을 쓴다.
// 서버 결과에는 'AI가 이해한 조건'·등록일이 없어서 그 부분과 최신순 정렬을 빼고, 서버가 준 안내 문구를 보여 준다.
const sorts = [
  { value: 'recommended', label: '추천순' },
  { value: 'priceAsc', label: '낮은 가격순' },
  { value: 'priceDesc', label: '높은 가격순' },
  { value: 'rating', label: '평점순' },
  { value: 'latest', label: '최신순' },
]
const sorters = {
  recommended: (a, b) => a.rank - b.rank,
  priceAsc: (a, b) => a.product.price - b.product.price || a.rank - b.rank,
  priceDesc: (a, b) => b.product.price - a.product.price || a.rank - b.rank,
  rating: (a, b) => (b.product.rating ?? 0) - (a.product.rating ?? 0) || a.rank - b.rank,
  latest: (a, b) => a.order - b.order,
}
const sampleSteps = ['요청 문장에서 조건을 찾고 있어요', '조건에 맞는 상품을 고르고 있어요', '추천 이유를 정리하고 있어요']
const serverSteps = ['요청 문장을 이해하고 있어요', '비슷한 상품을 찾고 있어요', '어울리는 상품과 이유를 고르고 있어요']
const engines = {
  sample: { search: (q, limited) => searchAi(q, { limited }), cached: cachedSearch, steps: sampleSteps },
  server: { search: (q) => searchAiServer(q), cached: cachedServerSearch, steps: serverSteps },
}
const MAX_LENGTH = 300

export default function AiSearchPage() {
  usePageTitle('AI 상품 검색')
  // 검색 문장은 개인적인 내용이 담길 수 있어 주소에 넣지 않고 화면 이동 정보(state)로만 넘긴다 (개발규칙 라우팅).
  // 뒤로 가기와 새로고침에는 남고, 정렬만 주소에 둔다.
  const navigate = useNavigate()
  const { state } = useLocation()
  const [params, setParams] = useSearchParams()
  const q = (state?.q ?? '').trim()
  const sort = sorts.some((s) => s.value === params.get('sort')) ? params.get('sort') : 'recommended'
  const [draft, setDraft] = useState(q)
  const [inputError, setInputError] = useState('')
  const [attempt, setAttempt] = useState(0)
  // 끝난 검색: { key, result } 또는 { key, error }. key가 지금 문장·시도와 다르면 검색 중이다.
  const [done, setDone] = useState(null)
  const [step, setStep] = useState(0)
  const { isWished, toggleWish } = useWish()
  const [picking, setPicking] = useState(null)
  const inputRef = useRef(null)

  const engine = engines[useCart().source === 'sample' ? 'sample' : 'server']
  const { steps } = engine
  const remaining = useAiRemaining()?.search ?? null // 모르면(실제 회원) null: 한도를 넘으면 검색할 때 429로 알려 준다
  const usedUp = remaining !== null && remaining <= 0
  const limited = remaining !== null // 샘플 로그인만 샘플 횟수를 센다
  const key = `${q}#${attempt}`
  const cached = q ? engine.cached(q) : null
  const outcome = cached ? { result: cached } : done?.key === key ? done : null
  const loading = Boolean(q) && !outcome

  useEffect(() => {
    if (!q || engine.cached(q)) return
    let alive = true
    const timers = [setTimeout(() => alive && setStep(1), 550), setTimeout(() => alive && setStep(2), 1100)]
    engine.search(q, limited)
      .then((result) => alive && setDone({ key, result }))
      .catch((error) => alive && setDone({ key, error }))
    return () => { alive = false; timers.forEach(clearTimeout); setStep(0) }
  }, [q, key, limited, engine])

  const handleSearch = (text) => {
    const next = text.trim()
    if (!next) { setInputError('찾고 싶은 상품을 문장으로 입력해 주세요.'); inputRef.current?.focus(); return }
    setInputError('')
    setDraft(next)
    const noReasons = outcome?.result?.fromServer && outcome.result.items.length > 0 && !outcome.result.picked
    if (next === q && (outcome?.error || noReasons)) setAttempt((n) => n + 1)
    else navigate('/ai', { state: { q: next } })
  }
  const setSort = (value) => setParams(value === 'recommended' ? {} : { sort: value }, { replace: true, state })

  const result = outcome?.result
  const error = outcome?.error
  const shownSorts = result?.fromServer ? sorts.filter((s) => s.value !== 'latest') : sorts // 서버 카드에는 등록일이 없다
  const items = result ? [...result.items].sort(sorters[shownSorts.some((s) => s.value === sort) ? sort : 'recommended']) : []

  return (
    <div className="cart-page ai-page">
      <header className="ai-hero">
        <p className="eyebrow">AI Search</p>
        <h1>원하는 걸 문장으로 말해 보세요</h1>
        <p className="muted">상황·분위기·가격·색상·크기를 한 문장에 담으면 AI가 조건을 찾아 상품을 추천하고 이유를 알려 드려요.</p>

        <form className="ai-search-form" onSubmit={(e) => { e.preventDefault(); handleSearch(draft) }} noValidate>
          <label className="sr" htmlFor="ai-query">AI 검색 문장</label>
          <textarea id="ai-query" ref={inputRef} rows={2} value={draft} maxLength={MAX_LENGTH}
            placeholder="예) 출근할 때 입을 10만원 이하 셔츠"
            aria-invalid={Boolean(inputError)} aria-describedby="ai-query-help"
            onChange={(e) => { setDraft(e.target.value); setInputError('') }}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); handleSearch(draft) } }} />
          <div className="ai-search-foot">
            <p id="ai-query-help" className={inputError ? 'field-error' : 'muted'}>
              {inputError || `${draft.length}/${MAX_LENGTH}자 · Enter로 검색, Shift+Enter로 줄바꿈`}
            </p>
            <button type="submit" className="btn" disabled={loading || usedUp}>{loading ? '찾는 중…' : 'AI 검색'}</button>
          </div>
        </form>

        <div className="ai-examples" aria-label="예시 문장">
          {aiExamples.map((ex) => (
            <button key={ex} type="button" className="ai-example" disabled={loading} onClick={() => handleSearch(ex)}>{ex}</button>
          ))}
        </div>
        <p className="ai-quota">
          {remaining === null ? <>AI 검색은 하루 <strong>{AI_DAILY_LIMIT}</strong>회까지</> : <>오늘 남은 AI 검색 <strong>{remaining}</strong>/{AI_DAILY_LIMIT}회</>} · 매일 자정(한국 시각)에 다시 채워져요. 같은 문장을 다시 보면 횟수가 줄지 않아요.
        </p>
      </header>

      <section className="ai-results" aria-live="polite" aria-busy={loading}>
        {!q && usedUp && (
          <div className="ai-state">
            <h2>오늘 AI 검색을 모두 사용했어요</h2>
            <p className="muted">자정(한국 시각)에 다시 쓸 수 있어요. 일반 검색과 쇼핑은 계속 이용할 수 있어요.</p>
            <Link className="btn secondary" to="/list/all">전체 상품 보기</Link>
          </div>
        )}

        {loading && (
          <div className="ai-state ai-loading" role="status">
            <span className="ai-spinner" aria-hidden="true" />
            <ol className="ai-steps">
              {steps.map((s, i) => <li key={s} className={i < step ? 'is-done' : i === step ? 'is-now' : ''}>{s}</li>)}
            </ol>
          </div>
        )}

        {error && (
          <div className="ai-state" role="alert">
            <h2>{error.code === 'AI_LIMIT' ? '오늘 AI 검색을 모두 사용했어요' : 'AI 추천을 받지 못했어요'}</h2>
            <p className="muted">
              {error.code === 'AI_LIMIT'
                ? '자정(한국 시각)에 다시 쓸 수 있어요. 대신 일반 검색으로 상품을 찾아보세요.'
                : `${error.message} 잠시 뒤 다시 시도하거나, 전체 상품에서 검색과 필터로 찾아보세요. 실패한 요청은 횟수에서 빠지지 않아요.`}
            </p>
            <div className="actions">
              {error.code !== 'AI_LIMIT' && <button type="button" className="btn" onClick={() => setAttempt((n) => n + 1)}>다시 시도</button>}
              <Link className="btn secondary" to="/list/all">전체 상품에서 찾기</Link>
            </div>
          </div>
        )}

        {result && result.conditions.outOfScope && (
          <div className="ai-state">
            <h2>상품을 찾는 요청만 도와드릴 수 있어요</h2>
            <p className="muted">입고 싶은 옷이나 두고 싶은 가구를 상황·가격·색상과 함께 말해 주세요. 위의 예시 문장을 눌러 봐도 좋아요.</p>
          </div>
        )}

        {result && !result.conditions.outOfScope && (
          <>
            {result.chips.length > 0 && (
              <div className="ai-understood">
                <p className="ai-understood-title">AI가 이해한 조건</p>
                <ul className="ai-chips">
                  {result.chips.map(([label, value]) => <li key={label + value}><span>{label}</span>{value}</li>)}
                </ul>
              </div>
            )}

            {items.length > 0 ? (
              <>
                {result.picked && result.message && <p className="ai-answer">{result.message}</p>}
                <div className="list-toolbar">
                  <p className="muted" role="status">‘{result.query}’ 추천 상품 {items.length}개{result.fromServer && !result.picked && ' · 비슷한 순서로 최대 10개'}</p>
                  <label className="sort-select">
                    <span className="sr">정렬</span>
                    <select value={sort} onChange={(e) => setSort(e.target.value)}>
                      {shownSorts.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                    </select>
                  </label>
                </div>
                <div className="ai-grid">
                  {items.map((item) => (
                    <AiCard key={item.product.id} item={item} wished={isWished(item.product)}
                      onToggleWish={toggleWish} onPick={(product, mode) => setPicking({ product, mode })} />
                  ))}
                </div>
                <p className="muted ai-foot-note">품절·판매 중지 상품은 추천에서 빠져요. 정렬을 바꿔도 AI를 다시 부르지 않아요.</p>
              </>
            ) : (
              <div className="ai-state">
                <h2>{result.fromServer && result.message ? result.message : '조건에 맞는 상품을 찾지 못했어요'}</h2>
                <p className="muted">맞지 않는 상품을 억지로 추천하지 않았어요. 가격이나 색상 같은 조건을 하나 빼거나 다르게 말해 보세요.</p>
                <Link className="btn secondary" to="/list/all">전체 상품에서 찾기</Link>
              </div>
            )}
          </>
        )}
      </section>

      {picking && <AiOptionDialog key={picking.product.id + picking.mode} target={picking} onClose={() => setPicking(null)} />}
    </div>
  )
}
