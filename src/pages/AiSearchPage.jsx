import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { HeartIcon } from '../components/Icons.jsx'
import { sampleAccountSummary } from '../data/sampleAccount.js'
import { AI_DAILY_LIMIT, aiExamples, cachedSearch, searchAi } from '../data/sampleAi.js'
import { addSampleItem, MAX_QUANTITY } from '../data/sampleCart.js'
import { sampleWishIds } from '../data/sampleMyPage.js'
import { getSampleDetail } from '../data/sampleProductDetail.js'
import { productPath } from '../data/sampleProducts.js'
import { won } from '../utils/format.js'

// S-03 AI 상품 검색 (F-AIS-01 입력 · 10 결과 · 11 결과 없음 · 12 오류 · 13 정렬, F-COM-04 이용 한도).
// 회원 전용(라우트에서 확인). 문장은 주소(?q=)에 담아 상세에서 돌아와도 같은 결과를 보여 준다.
// 정렬은 이미 받은 추천 목록만 다시 줄 세우고 AI를 다시 부르지 않는다.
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
const steps = ['요청 문장에서 조건을 찾고 있어요', '조건에 맞는 상품을 고르고 있어요', '추천 이유를 정리하고 있어요']
const MAX_LENGTH = 300

// 장바구니 담기·바로 구매 전에 옵션과 수량을 확인한다. 고를 옵션이 하나면 선택을 생략한다.
function OptionDialog({ target, onClose }) {
  const ref = useRef(null)
  const navigate = useNavigate()
  const detail = getSampleDetail(target.product.id)
  const available = detail.options.filter((o) => o.stock > 0)
  const clothes = detail.category === 'clothes'
  const [optionId, setOptionId] = useState(available.length === 1 ? available[0].optionId : '')
  const [quantity, setQuantity] = useState(1)
  const [message, setMessage] = useState('')
  const option = detail.options.find((o) => o.optionId === optionId)
  const maxQty = option ? Math.min(MAX_QUANTITY, option.stock) : MAX_QUANTITY

  useEffect(() => { ref.current?.showModal() }, [])

  const confirm = (e) => {
    e.preventDefault()
    if (!option) { setMessage(clothes ? '사이즈를 골라 주세요.' : '옵션을 골라 주세요.'); return }
    const line = { productId: detail.id, option: option.label, extraPrice: option.extraPrice, quantity, stock: option.stock }
    if (target.mode === 'buy') { navigate('/checkout', { state: { direct: [line] } }); return }
    if (!addSampleItem(line)) { setMessage(`장바구니에 담긴 수량까지 합치면 재고(${option.stock}개)를 넘어요.`); return }
    navigate('/cart')
  }

  return (
    <dialog ref={ref} className="ai-dialog" aria-labelledby="ai-dialog-title" onClose={onClose}>
      <form onSubmit={confirm}>
        <h2 id="ai-dialog-title">{target.mode === 'buy' ? '바로 구매' : '장바구니 담기'}</h2>
        <div className="ai-dialog-product">
          <img src={detail.imageUrl} alt="" />
          <div><p className="product-type">{detail.type}</p><p className="ai-dialog-name">{detail.name}</p></div>
        </div>
        {available.length > 1 ? (
          <fieldset className="pd-option-set">
            <legend>{clothes ? '사이즈' : '옵션'}</legend>
            <div className={clothes ? 'size-grid' : 'option-list'}>
              {detail.options.map((o) => (
                <label key={o.optionId} className={`option-chip${o.stock === 0 ? ' is-out' : ''}`}>
                  <input type="radio" name="ai-option" className="sr" value={o.optionId} disabled={o.stock === 0}
                    checked={optionId === o.optionId} onChange={() => { setOptionId(o.optionId); setQuantity(1); setMessage('') }} />
                  <span>{clothes ? o.size : o.label}</span>
                  {o.extraPrice > 0 && <span className="option-extra">+{won(o.extraPrice)}</span>}
                  {o.stock === 0 ? <span className="option-state">품절</span> : o.stock <= 3 && <span className="option-state low">{o.stock}개 남음</span>}
                </label>
              ))}
            </div>
          </fieldset>
        ) : (
          <p className="pd-row"><span className="muted">옵션</span> {option.label}</p>
        )}
        <div className="pd-row pd-qty">
          <span className="muted">수량</span>
          <div className="qty" role="group" aria-label="수량">
            <button type="button" aria-label="수량 줄이기" disabled={quantity <= 1} onClick={() => setQuantity((n) => n - 1)}>−</button>
            <input type="number" value={quantity} min={1} max={maxQty} aria-label="수량"
              onChange={(e) => setQuantity(Math.max(1, Math.min(maxQty, Number(e.target.value) || 1)))} />
            <button type="button" aria-label="수량 늘리기" disabled={quantity >= maxQty} onClick={() => setQuantity((n) => n + 1)}>+</button>
          </div>
        </div>
        <p className="ai-dialog-total">
          <span>합계</span><strong>{won((detail.price + (option?.extraPrice ?? 0)) * quantity)}</strong>
        </p>
        {message && <p className="field-error" role="alert">{message}</p>}
        <div className="actions">
          <button type="button" className="btn secondary" onClick={() => ref.current.close()}>취소</button>
          <button type="submit" className="btn">{target.mode === 'buy' ? '주문서로' : '담기'}</button>
        </div>
      </form>
    </dialog>
  )
}

function AiCard({ item, wished, onToggleWish, onPick }) {
  const { product: p, reason } = item
  return (
    <article className="ai-card">
      <Link to={productPath(p)} className="ai-card-thumb"><img src={p.imageUrl} alt="" loading="lazy" /></Link>
      <div className="ai-card-body">
        <p className="product-type">{p.type}</p>
        <h3><Link to={productPath(p)}>{p.name}</Link></h3>
        <p className="ai-card-price">{won(p.price)}
          <span className="product-rating">{p.reviewCount > 0 ? <> · <span aria-hidden="true">★</span><span className="sr">평균 평점</span> {p.rating.toFixed(1)} ({p.reviewCount})</> : ' · 리뷰 없음'}</span>
        </p>
        <div className="ai-reason"><span className="ai-reason-label">추천 이유</span><p>{reason}</p></div>
        <div className="ai-card-actions">
          <button type="button" className="btn secondary" onClick={() => onPick(p, 'cart')}>장바구니 담기</button>
          <button type="button" className="btn" onClick={() => onPick(p, 'buy')}>바로 구매</button>
        </div>
      </div>
      <button type="button" className="wish-button" aria-pressed={wished}
        aria-label={wished ? `${p.name} 찜 해제` : `${p.name} 찜하기`} onClick={() => onToggleWish(p)}>
        <HeartIcon size={20} filled={wished} />
      </button>
    </article>
  )
}

export default function AiSearchPage() {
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
  const [wished, setWished] = useState(() => new Set(sampleWishIds))
  const [picking, setPicking] = useState(null)
  const inputRef = useRef(null)

  const key = `${q}#${attempt}`
  const cached = q ? cachedSearch(q) : null
  const outcome = cached ? { result: cached } : done?.key === key ? done : null
  const loading = Boolean(q) && !outcome

  useEffect(() => {
    if (!q || cachedSearch(q)) return
    let alive = true
    const timers = [setTimeout(() => alive && setStep(1), 550), setTimeout(() => alive && setStep(2), 1100)]
    searchAi(q)
      .then((result) => alive && setDone({ key, result }))
      .catch((error) => alive && setDone({ key, error }))
    return () => { alive = false; timers.forEach(clearTimeout); setStep(0) }
  }, [q, key])

  const submit = (text) => {
    const next = text.trim()
    if (!next) { setInputError('찾고 싶은 상품을 문장으로 입력해 주세요.'); inputRef.current?.focus(); return }
    setInputError('')
    setDraft(next)
    if (next === q && outcome?.error) setAttempt((n) => n + 1)
    else navigate('/ai', { state: { q: next } })
  }
  const toggleWish = (p) => setWished((prev) => { const n = new Set(prev); if (n.has(p.id)) n.delete(p.id); else n.add(p.id); return n })
  const setSort = (value) => setParams(value === 'recommended' ? {} : { sort: value }, { replace: true, state })

  const remaining = sampleAccountSummary.aiRemaining
  const result = outcome?.result
  const error = outcome?.error
  const items = result ? [...result.items].sort(sorters[sort]) : []

  return (
    <div className="cart-page ai-page">
      <header className="ai-hero">
        <p className="eyebrow">AI Search</p>
        <h1>원하는 걸 문장으로 말해 보세요</h1>
        <p className="muted">상황·분위기·가격·색상·크기를 한 문장에 담으면 AI가 조건을 찾아 상품을 추천하고 이유를 알려 드려요.</p>

        <form className="ai-search-form" onSubmit={(e) => { e.preventDefault(); submit(draft) }} noValidate>
          <label className="sr" htmlFor="ai-query">AI 검색 문장</label>
          <textarea id="ai-query" ref={inputRef} rows={2} value={draft} maxLength={MAX_LENGTH}
            placeholder="예) 출근할 때 입을 10만원 이하 셔츠"
            aria-invalid={Boolean(inputError)} aria-describedby="ai-query-help"
            onChange={(e) => { setDraft(e.target.value); setInputError('') }}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); submit(draft) } }} />
          <div className="ai-search-foot">
            <p id="ai-query-help" className={inputError ? 'field-error' : 'muted'}>
              {inputError || `${draft.length}/${MAX_LENGTH}자 · Enter로 검색, Shift+Enter로 줄바꿈`}
            </p>
            <button type="submit" className="btn" disabled={loading || remaining <= 0}>{loading ? '찾는 중…' : 'AI 검색'}</button>
          </div>
        </form>

        <div className="ai-examples" aria-label="예시 문장">
          {aiExamples.map((ex) => (
            <button key={ex} type="button" className="ai-example" disabled={loading} onClick={() => submit(ex)}>{ex}</button>
          ))}
        </div>
        <p className="ai-quota">
          오늘 남은 AI 검색 <strong>{remaining}</strong>/{AI_DAILY_LIMIT}회 · 매일 자정(한국 시각)에 다시 채워져요. 같은 문장을 다시 보면 횟수가 줄지 않아요.
        </p>
      </header>

      <section className="ai-results" aria-live="polite" aria-busy={loading}>
        {!q && remaining <= 0 && (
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
            <div className="ai-understood">
              <p className="ai-understood-title">AI가 이해한 조건</p>
              <ul className="ai-chips">
                {result.chips.map(([label, value]) => <li key={label + value}><span>{label}</span>{value}</li>)}
              </ul>
            </div>

            {items.length > 0 ? (
              <>
                <div className="list-toolbar">
                  <p className="muted" role="status">‘{result.query}’ 추천 상품 {items.length}개</p>
                  <label className="sort-select">
                    <span className="sr">정렬</span>
                    <select value={sort} onChange={(e) => setSort(e.target.value)}>
                      {sorts.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                    </select>
                  </label>
                </div>
                <div className="ai-grid">
                  {items.map((item) => (
                    <AiCard key={item.product.id} item={item} wished={wished.has(item.product.id)}
                      onToggleWish={toggleWish} onPick={(product, mode) => setPicking({ product, mode })} />
                  ))}
                </div>
                <p className="muted ai-foot-note">품절·판매 중지 상품은 추천에서 빠져요. 정렬을 바꿔도 AI를 다시 부르지 않아요.</p>
              </>
            ) : (
              <div className="ai-state">
                <h2>조건에 맞는 상품을 찾지 못했어요</h2>
                <p className="muted">맞지 않는 상품을 억지로 추천하지 않았어요. 가격이나 색상 같은 조건을 하나 빼거나 다르게 말해 보세요.</p>
                <Link className="btn secondary" to="/list/all">전체 상품에서 찾기</Link>
              </div>
            )}
          </>
        )}
      </section>

      {picking && <OptionDialog key={picking.product.id + picking.mode} target={picking} onClose={() => setPicking(null)} />}
    </div>
  )
}
