import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { isBackendOff } from '../api/client.js'
import { fetchProducts } from '../api/products.js'
import { useAuth } from '../auth/AuthContext.jsx'
import ProductCard from '../components/ProductCard.jsx'
import { Empty } from '../components/ui.jsx'
import { sampleWishIds } from '../data/sampleMyPage.js'
import { sampleProductList } from '../data/sampleProductList.js'
import { categoryName, findSample, sampleProducts } from '../data/sampleProducts.js'

// C-01 의류 목록 / F-01 가구 목록 / S-02 검색 결과 (F-PRD-03 목록 · 04 검색 · 05 필터 · 06 정렬, F-WIS-01·03 찜).
// 조건은 모두 주소(쿼리스트링)에 담아 뒤로 가기·새로고침에도 유지한다. API: GET /api/products, /api/categories
// 목록 API가 종류·색상을 하나씩만 받으므로 하나만 고를 수 있다. 찜은 아직 샘플이다.
const sorts = [
  { value: 'latest', label: '최신순' },
  { value: 'rating', label: '평점순' },
  { value: 'priceAsc', label: '낮은 가격순' },
  { value: 'priceDesc', label: '높은 가격순' },
]
const ranges = {
  price: { label: '가격', unit: '원', min: 'minPrice', max: 'maxPrice' },
  width: { label: '가로', unit: 'mm', min: 'minWidth', max: 'maxWidth' },
  depth: { label: '깊이', unit: 'mm', min: 'minDepth', max: 'maxDepth' },
  height: { label: '높이', unit: 'mm', min: 'minHeight', max: 'maxHeight' },
}
const PAGE_SIZE = 24
const rangeKeys = Object.values(ranges).flatMap((r) => [r.min, r.max])
// 사이즈·소재·태그 필터는 선택지 API(GET /api/filters)와 목록 API의 태그 조건이 준비되면 넣는다
const filterKeys = ['type', 'color', ...rangeKeys]
// 색상 이름도 /api/filters가 생기기 전까지는 샘플 상품에 있는 이름(= DB 더미 색상)을 쓴다
const colorNames = (category) => [...new Set(sampleProducts.filter((p) => category === 'all' || p.category === category).map((p) => p.color))]

// 주소에 담긴 조건으로 목록을 불러온다. 조건이 바뀌면 새 결과가 올 때까지 이전 목록을 흐리게 남겨 둔다.
function useProductList(query) {
  const key = JSON.stringify(query)
  const [state, setState] = useState({ key: null })
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    const conditions = JSON.parse(key)
    fetchProducts(conditions, { signal: controller.signal })
      .then((data) => { if (!controller.signal.aborted) setState({ key, data }) })
      .catch((error) => {
        if (controller.signal.aborted) return
        if (isBackendOff(error)) setState({ key, data: sampleProductList(conditions), offline: true })
        else setState({ key, error })
      })
    return () => controller.abort()
  }, [key, attempt])
  return { ...state, loading: state.key !== key, retry: () => { setState({ key: null }); setAttempt((n) => n + 1) } }
}

function Pager({ page, totalPages, linkTo }) {
  if (totalPages <= 1) return null
  const first = Math.max(1, Math.min(page - 2, totalPages - 4))
  const pages = Array.from({ length: Math.min(5, totalPages) }, (_, i) => first + i)
  const go = (n, label, text) => (
    <Link key={label} to={linkTo(n)} aria-label={label} aria-current={n === page ? 'page' : undefined} onClick={() => window.scrollTo(0, 0)}>{text}</Link>
  )
  return (
    <nav className="pager" aria-label="페이지">
      {page > 1 && go(page - 1, '이전 페이지', '←')}
      {pages.map((n) => go(n, `${n}페이지`, n))}
      {page < totalPages && go(page + 1, '다음 페이지', '→')}
    </nav>
  )
}

function RangeFilter({ kind, params, onApply }) {
  const r = ranges[kind]
  const [min, setMin] = useState(params.get(r.min) ?? '')
  const [max, setMax] = useState(params.get(r.max) ?? '')
  const [error, setError] = useState('')
  const apply = (e) => {
    e.preventDefault()
    if ([min, max].some((v) => v !== '' && !/^\d{1,9}$/.test(v))) { setError('0 이상의 숫자로 입력해 주세요.'); return }
    if (min !== '' && max !== '' && Number(min) > Number(max)) { setError('최소값이 최대값보다 클 수 없어요.'); return }
    setError('')
    onApply({ [r.min]: min, [r.max]: max })
  }
  return (
    <form className="range-filter" onSubmit={apply} noValidate>
      <div className="range-inputs">
        <input type="number" min="0" inputMode="numeric" value={min} placeholder="최소" aria-label={`${r.label} 최소 (${r.unit})`}
          onChange={(e) => setMin(e.target.value)} />
        <span aria-hidden="true">~</span>
        <input type="number" min="0" inputMode="numeric" value={max} placeholder="최대" aria-label={`${r.label} 최대 (${r.unit})`}
          onChange={(e) => setMax(e.target.value)} />
        <button type="submit" className="btn secondary">적용</button>
      </div>
      {error && <p className="field-error" role="alert">{error}</p>}
    </form>
  )
}

function ChipGroup({ title, name, options, selected, onToggle }) {
  if (options.length === 0) return null
  return (
    <fieldset className="filter-group">
      <legend>{title}</legend>
      <div className="filter-chips">
        {options.map((o) => (
          <label key={o} className="filter-chip">
            <input type="checkbox" name={name} className="sr" checked={selected.includes(o)} onChange={() => onToggle(o)} />
            <span>{o}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export default function ProductListPage() {
  const { category = 'all' } = useParams()
  if (!categoryName[category]) {
    return (
      <div className="cart-page">
        <Empty title="없는 카테고리예요" desc="의류 또는 가구에서 상품을 찾아보세요.">
          <Link className="btn secondary" to="/list/all">전체 상품 보기</Link>
        </Empty>
      </div>
    )
  }

  return <ProductList category={category} />
}

function ProductList({ category }) {
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const location = useLocation()
  const { isMember } = useAuth()
  const [wished, setWished] = useState(() => new Set(sampleWishIds.map((id) => findSample(id)?.productNo)))

  const keyword = params.get('keyword') ?? ''
  const sort = sorts.some((s) => s.value === params.get('sort')) ? params.get('sort') : 'latest'
  const page = /^[1-9]\d{0,5}$/.test(params.get('page') ?? '') ? Number(params.get('page')) : 1
  const { data, offline, error, loading, retry } = useProductList({
    category, keyword, sort, page, size: PAGE_SIZE,
    ...Object.fromEntries(filterKeys.map((k) => [k, params.get(k) ?? ''])),
  })

  const nextParams = (changes) => {
    const next = new URLSearchParams(params)
    next.delete('page') // 조건이 바뀌면 첫 페이지부터
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)))
    return next
  }
  const update = (changes) => setParams(nextParams(changes))
  const toggle = (key) => (value) => update({ [key]: params.get(key) === value ? '' : value })
  const selected = (key) => (params.get(key) ? [params.get(key)] : [])
  const activeCount = filterKeys.filter((k) => params.get(k)).length
  const reset = () => setParams(keyword ? { keyword } : {})
  const toggleWish = (product) => {
    if (!isMember) { navigate('/login', { state: { from: location.pathname + location.search } }); return }
    setWished((prev) => { const n = new Set(prev); if (n.has(product.id)) n.delete(product.id); else n.add(product.id); return n })
  }
  const title = keyword ? `‘${keyword}’ 검색 결과` : categoryName[category]
  const tabs = ['all', 'clothes', 'furniture']

  return (
    <div className="cart-page list-page">
      {offline && <p className="notice">백엔드가 꺼져 있어서 샘플 상품을 보여 드려요. (개발할 때만 보이는 안내)</p>}
      <header className="cart-head list-head">
        <div>
          <p className="eyebrow">{keyword ? 'Search' : { all: 'All Products', clothes: 'Clothing', furniture: 'Furniture' }[category]}</p>
          <h1>{title}</h1>
          <nav className="list-tabs" aria-label="카테고리">
            {tabs.map((c) => (
              <Link key={c} to={{ pathname: `/list/${c}`, search: keyword ? `?keyword=${encodeURIComponent(keyword)}` : '' }}
                aria-current={c === category ? 'page' : undefined}>{c === 'all' ? '전체' : categoryName[c]}</Link>
            ))}
          </nav>
        </div>
      </header>

      <div className="list-layout">
        <aside className="list-filters" aria-label="필터">
          <div className="list-filters-head">
            <h2>필터{activeCount > 0 && <span className="count-dot">{activeCount}</span>}</h2>
            <button type="button" className="link" disabled={!activeCount} onClick={reset}>초기화</button>
          </div>
          <ChipGroup title="종류" name="type" options={data?.types ?? []} selected={selected('type')} onToggle={toggle('type')} />
          <fieldset className="filter-group">
            <legend>가격 (원)</legend>
            <RangeFilter key={`price-${params.get('minPrice')}-${params.get('maxPrice')}`} kind="price" params={params} onApply={update} />
          </fieldset>
          <ChipGroup title="색상" name="color" options={colorNames(category)} selected={selected('color')} onToggle={toggle('color')} />
          {category === 'furniture' && ['width', 'depth', 'height'].map((k) => (
            <fieldset key={k} className="filter-group">
              <legend>{ranges[k].label} (mm)</legend>
              <RangeFilter key={`${k}-${params.get(ranges[k].min)}-${params.get(ranges[k].max)}`} kind={k} params={params} onApply={update} />
            </fieldset>
          ))}
        </aside>

        <section aria-label="상품 목록" className="list-main">
          <div className="list-toolbar">
            <p className="muted" role="status">{data ? `상품 ${data.total}개` : loading ? '상품을 불러오는 중이에요…' : ''}</p>
            <label className="sort-select">
              <span className="sr">정렬</span>
              <select value={sort} onChange={(e) => update({ sort: e.target.value === 'latest' ? '' : e.target.value })}>
                {sorts.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </label>
          </div>

          {error && !loading && (
            <Empty title="상품을 불러오지 못했어요" desc={error.status === 400 ? '필터에 넣은 값을 확인해 주세요.' : '잠시 후 다시 시도해 주세요.'}>
              {error.status === 400
                ? <button type="button" className="btn secondary" onClick={reset}>필터 초기화</button>
                : <button type="button" className="btn secondary" onClick={retry}>다시 시도</button>}
            </Empty>
          )}
          {data?.items.length > 0 && (
            <>
              <div className={`product-grid product-grid--3${loading ? ' is-loading' : ''}`} aria-busy={loading}>
                {data.items.map((p) => (
                  <ProductCard key={p.id} product={p} wished={isMember && wished.has(p.id)} onToggleWish={toggleWish} />
                ))}
              </div>
              <Pager page={page} totalPages={data.totalPages} linkTo={(n) => ({ search: `?${nextParams({ page: n > 1 ? String(n) : '' })}` })} />
            </>
          )}
          {data?.items.length === 0 && data.total > 0 && (
            <Empty title="없는 페이지예요" desc="첫 페이지부터 다시 볼 수 있어요.">
              <button type="button" className="btn secondary" onClick={() => update({})}>첫 페이지로</button>
            </Empty>
          )}
          {data?.total === 0 && (
            <Empty title={keyword ? `‘${keyword}’에 맞는 상품이 없어요` : '조건에 맞는 상품이 없어요'}
              desc={keyword ? '다른 말로 검색하거나, AI 검색에 원하는 분위기를 문장으로 말해 보세요.' : '필터를 줄이거나 초기화해 보세요.'}>
              <div className="actions" style={{ justifyContent: 'center' }}>
                {activeCount > 0 && <button type="button" className="btn secondary" onClick={reset}>필터 초기화</button>}
                {keyword && <Link className="btn" to={`/ai?q=${encodeURIComponent(keyword)}`}>AI 검색으로 찾기</Link>}
              </div>
            </Empty>
          )}
        </section>
      </div>
    </div>
  )
}
