import { useState } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import ProductCard from '../components/ProductCard.jsx'
import { Empty } from '../components/ui.jsx'
import { sampleWishIds } from '../data/sampleMyPage.js'
import { getSampleDetail } from '../data/sampleProductDetail.js'
import { categoryName, sampleProducts, subCategories } from '../data/sampleProducts.js'

// C-01 의류 목록 / F-01 가구 목록 / S-02 검색 결과 (F-PRD-03 목록 · 04 검색 · 05 필터 · 06 정렬, F-WIS-01·03 찜).
// 조건은 모두 주소(쿼리스트링)에 담아 뒤로 가기·새로고침에도 유지한다. API: GET /api/products?categoryId&keyword&...&sort
// 샘플 상품은 배열 앞쪽이 최신이다.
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
const list = (params, key) => (params.get(key) ? params.get(key).split(',') : [])
const num = (params, key) => (params.get(key) === null || params.get(key) === '' ? null : Number(params.get(key)))

// 상세 데이터까지 합친 검색 대상 (실제로는 서버가 처리). 관리자 수정이 바로 보이게 그릴 때마다 만든다.
const catalog = () => sampleProducts.map((p, order) => {
  const d = getSampleDetail(p.id)
  return {
    ...p, order, brand: d.brand,
    materials: d.materials.map(([name]) => name),
    sizes: p.category === 'clothes' ? d.options.map((o) => o.size) : [],
    dims: p.category === 'furniture' ? d.options : [],
  }
})
const uniq = (arr) => [...new Set(arr)]

function search(items, keyword) {
  const q = keyword.trim().toLowerCase()
  if (!q) return items
  // 카테고리·종류 이름이 그대로 맞으면 그 상품을 먼저, 이름·브랜드·태그 부분 일치는 뒤에 (중복 제거)
  const exact = items.filter((p) => [categoryName[p.category], p.type].some((v) => v.toLowerCase() === q))
  const partial = items.filter((p) => !exact.includes(p) &&
    [p.name, p.brand, p.type, categoryName[p.category], ...p.tags].some((v) => v.toLowerCase().includes(q)))
  return [...exact, ...partial]
}

function RangeFilter({ kind, params, onApply }) {
  const r = ranges[kind]
  const [min, setMin] = useState(params.get(r.min) ?? '')
  const [max, setMax] = useState(params.get(r.max) ?? '')
  const [error, setError] = useState('')
  const apply = (e) => {
    e.preventDefault()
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

function ChipGroup({ title, name, options, selected, onToggle, counts }) {
  if (options.length === 0) return null
  return (
    <fieldset className="filter-group">
      <legend>{title}</legend>
      <div className="filter-chips">
        {options.map((o) => (
          <label key={o} className="filter-chip">
            <input type="checkbox" name={name} className="sr" checked={selected.includes(o)} onChange={() => onToggle(o)} />
            <span>{o}{counts && <span className="chip-count"> {counts[o]}</span>}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export default function ProductListPage() {
  const { category = 'all' } = useParams()
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const location = useLocation()
  const { isMember } = useAuth()
  const [wished, setWished] = useState(() => new Set(sampleWishIds))

  if (!categoryName[category]) {
    return (
      <div className="cart-page">
        <Empty title="없는 카테고리예요" desc="의류 또는 가구에서 상품을 찾아보세요.">
          <Link className="btn secondary" to="/list/all">전체 상품 보기</Link>
        </Empty>
      </div>
    )
  }

  const keyword = params.get('keyword') ?? ''
  const sort = sorts.some((s) => s.value === params.get('sort')) ? params.get('sort') : 'latest'
  const inCategory = catalog().filter((p) => category === 'all' || p.category === category)
  const showClothes = category !== 'furniture'

  // 선택지는 지금 카테고리의 상품에서 뽑는다
  // 종류는 상품이 없어도 DB 하위 카테고리를 모두 보여 준다 (개수 0으로 표시)
  const typeOptions = (category === 'all' ? [...subCategories.clothes, ...subCategories.furniture] : subCategories[category]).map((c) => c.name)
  const typeCounts = Object.fromEntries(typeOptions.map((t) => [t, inCategory.filter((p) => p.type === t).length]))
  const colorOptions = uniq(inCategory.map((p) => p.color))
  const materialOptions = uniq(inCategory.flatMap((p) => p.materials))
  const sizeOptions = uniq(inCategory.flatMap((p) => p.sizes))
  const tagOptions = uniq(inCategory.flatMap((p) => p.tags))

  const sel = { type: list(params, 'type'), color: list(params, 'color'), material: list(params, 'material'), size: list(params, 'size'), tag: list(params, 'tag') }
  const between = (v, lo, hi) => (lo === null || v >= lo) && (hi === null || v <= hi)
  const dimOk = (p) => {
    const keys = ['width', 'depth', 'height']
    if (keys.every((k) => num(params, ranges[k].min) === null && num(params, ranges[k].max) === null)) return true
    if (p.category !== 'furniture') return false
    // 옵션 중 하나라도 모든 치수 범위에 들어오면 통과
    return p.dims.some((o) => keys.every((k) => between(o[`${k}Mm`], num(params, ranges[k].min), num(params, ranges[k].max))))
  }

  let items = search(inCategory, keyword).filter((p) =>
    (!sel.type.length || sel.type.includes(p.type)) &&
    (!sel.color.length || sel.color.includes(p.color)) &&
    (!sel.material.length || p.materials.some((m) => sel.material.includes(m))) &&
    (!sel.size.length || p.sizes.some((s) => sel.size.includes(s))) &&
    (!sel.tag.length || p.tags.some((t) => sel.tag.includes(t))) &&
    between(p.price, num(params, 'minPrice'), num(params, 'maxPrice')) &&
    dimOk(p))
  if (!keyword || sort !== 'latest') {
    const by = {
      latest: (a, b) => a.order - b.order,
      rating: (a, b) => (b.rating ?? 0) - (a.rating ?? 0) || a.order - b.order,
      priceAsc: (a, b) => a.price - b.price || a.order - b.order,
      priceDesc: (a, b) => b.price - a.price || a.order - b.order,
    }[sort]
    items = [...items].sort(by)
  }

  const update = (changes) => {
    const next = new URLSearchParams(params)
    Object.entries(changes).forEach(([k, v]) => (v === '' || v === null || v === undefined ? next.delete(k) : next.set(k, v)))
    setParams(next)
  }
  const toggleIn = (key) => (value) => {
    const cur = list(params, key)
    update({ [key]: (cur.includes(value) ? cur.filter((v) => v !== value) : [...cur, value]).join(',') })
  }
  const filterKeys = ['type', 'color', 'material', 'size', 'tag', ...Object.values(ranges).flatMap((r) => [r.min, r.max])]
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
          <ChipGroup title="종류" name="type" options={typeOptions} counts={typeCounts} selected={sel.type} onToggle={toggleIn('type')} />
          <fieldset className="filter-group">
            <legend>가격 (원)</legend>
            <RangeFilter key={`price-${params.get('minPrice')}-${params.get('maxPrice')}`} kind="price" params={params} onApply={update} />
          </fieldset>
          <ChipGroup title="색상" name="color" options={colorOptions} selected={sel.color} onToggle={toggleIn('color')} />
          {showClothes && <ChipGroup title="사이즈" name="size" options={sizeOptions} selected={sel.size} onToggle={toggleIn('size')} />}
          <ChipGroup title="소재" name="material" options={materialOptions} selected={sel.material} onToggle={toggleIn('material')} />
          <ChipGroup title="태그" name="tag" options={tagOptions} selected={sel.tag} onToggle={toggleIn('tag')} />
          {category === 'furniture' && ['width', 'depth', 'height'].map((k) => (
            <fieldset key={k} className="filter-group">
              <legend>{ranges[k].label} (mm)</legend>
              <RangeFilter key={`${k}-${params.get(ranges[k].min)}-${params.get(ranges[k].max)}`} kind={k} params={params} onApply={update} />
            </fieldset>
          ))}
        </aside>

        <section aria-label="상품 목록" className="list-main">
          <div className="list-toolbar">
            <p className="muted" role="status">상품 {items.length}개</p>
            <label className="sort-select">
              <span className="sr">정렬</span>
              <select value={sort} onChange={(e) => update({ sort: e.target.value === 'latest' ? '' : e.target.value })}>
                {sorts.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </label>
          </div>

          {items.length > 0 ? (
            <div className="product-grid product-grid--3">
              {items.map((p) => (
                <ProductCard key={p.id} product={p} wished={isMember && wished.has(p.id)} onToggleWish={toggleWish} />
              ))}
            </div>
          ) : (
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
