import { Link, useSearchParams } from 'react-router-dom'
import { fetchFilterOptions, fetchProducts } from '../../api/productApi.js'
import { Empty } from '../common/Empty.jsx'
import { Pager } from '../common/Pager.jsx'
import { FilterChipGroup } from './FilterChipGroup.jsx'
import { ProductCard } from './ProductCard.jsx'
import { ProductRangeFilter } from './ProductRangeFilter.jsx'
import { categoryName, productPath } from '../../data/sampleProducts.js'
import { sampleFilterOptions } from '../../data/sampleFilterOptions.js'
import { sampleProductList } from '../../data/sampleProductList.js'
import { usePageTitle } from '../../hooks/usePageTitle.js'
import { useRequest } from '../../hooks/useRequest.js'
import { useWish } from '../../hooks/useWish.js'
import { productRanges } from '../../utils/productRanges.js'

const sorts = [
  { value: 'latest', label: '최신순' },
  { value: 'rating', label: '평점순' },
  { value: 'priceAsc', label: '낮은 가격순' },
  { value: 'priceDesc', label: '높은 가격순' },
]
const PAGE_SIZE = 24
const rangeKeys = Object.values(productRanges).flatMap((r) => [r.min, r.max])
// 여러 개 고를 수 있는 필터. 주소에는 ?color=블랙&color=베이지처럼 담는다. 같은 필터끼리는 하나라도 맞으면, 다른 필터끼리는 모두 맞아야 나온다
// 태그 필터는 목록 API에 태그 조건이 준비되면 넣는다
const chipKeys = ['type', 'brandId', 'color', 'sizeId', 'materialId']
const noOptions = { brands: [], sizes: [], materials: [], colors: [] } // 선택지를 불러오지 못하면 그 필터만 숨긴다

export function ProductList({ category }) {
  const [params, setParams] = useSearchParams()
  const { isWished, toggleWish } = useWish()

  const keyword = params.get('keyword') ?? ''
  const sort = sorts.some((s) => s.value === params.get('sort')) ? params.get('sort') : 'latest'
  const page = /^[1-9]\d{0,5}$/.test(params.get('page') ?? '') ? Number(params.get('page')) : 1
  const { data, offline, error, loading, retry } = useRequest({
    category, keyword, sort, page, size: PAGE_SIZE,
    ...Object.fromEntries(chipKeys.map((k) => [k, params.getAll(k)])),
    ...Object.fromEntries(rangeKeys.map((k) => [k, params.get(k) ?? ''])),
  }, fetchProducts, sampleProductList)
  const { data: options = noOptions } = useRequest({ category }, fetchFilterOptions, sampleFilterOptions)

  const nextParams = (changes) => {
    const next = new URLSearchParams(params)
    next.delete('page') // 조건이 바뀌면 첫 페이지부터
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)))
    return next
  }
  const handleUpdate = (changes) => setParams(nextParams(changes))
  const selected = (key) => params.getAll(key)
  const toggle = (key) => (value) => {
    const next = nextParams({})
    const values = selected(key)
    next.delete(key)
    ;(values.includes(value) ? values.filter((v) => v !== value) : [...values, value]).forEach((v) => next.append(key, v))
    setParams(next)
  }
  const activeCount = chipKeys.flatMap(selected).length + rangeKeys.filter((k) => params.get(k)).length // 고른 값의 수
  const handleReset = () => setParams(keyword ? { keyword } : {})
  const title = keyword ? `‘${keyword}’ 검색 결과` : categoryName[category]
  usePageTitle(title)
  const colorQuery = selected('color').length ? `?${new URLSearchParams(selected('color').map((c) => ['color', c]))}` : '' // 상세에서도 고른 색상부터 보여 준다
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
            <button type="button" className="link" disabled={!activeCount} onClick={handleReset}>초기화</button>
          </div>
          <FilterChipGroup title="종류" name="type" options={data?.types ?? []} selected={selected('type')} onToggle={toggle('type')} />
          <fieldset className="filter-group">
            <legend>가격 (원)</legend>
            <ProductRangeFilter key={`price-${params.get('minPrice')}-${params.get('maxPrice')}`} kind="price" params={params} onApply={handleUpdate} />
          </fieldset>
          <FilterChipGroup title="브랜드" name="brand" options={options.brands} selected={selected('brandId')} onToggle={toggle('brandId')} />
          <FilterChipGroup title="색상" name="color" options={options.colors} selected={selected('color')} onToggle={toggle('color')} />
          {category !== 'furniture' && (
            <FilterChipGroup title="사이즈" name="size" options={options.sizes} selected={selected('sizeId')} onToggle={toggle('sizeId')} />
          )}
          <FilterChipGroup title="소재" name="material" options={options.materials} selected={selected('materialId')} onToggle={toggle('materialId')} />
          {category === 'furniture' && ['width', 'depth', 'height'].map((k) => (
            <fieldset key={k} className="filter-group">
              <legend>{productRanges[k].label} (mm)</legend>
              <ProductRangeFilter key={`${k}-${params.get(productRanges[k].min)}-${params.get(productRanges[k].max)}`} kind={k} params={params} onApply={handleUpdate} />
            </fieldset>
          ))}
        </aside>

        <section aria-label="상품 목록" className="list-main">
          <div className="list-toolbar">
            <p className="muted" role="status">{data ? `상품 ${data.total}개` : loading ? '상품을 불러오는 중이에요…' : ''}</p>
            <label className="sort-select">
              <span className="sr">정렬</span>
              <select value={sort} onChange={(e) => handleUpdate({ sort: e.target.value === 'latest' ? '' : e.target.value })}>
                {sorts.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </label>
          </div>

          {error && !loading && (
            <Empty title="상품을 불러오지 못했어요" desc={error.status === 400 ? '필터에 넣은 값을 확인해 주세요.' : '잠시 후 다시 시도해 주세요.'}>
              {error.status === 400
                ? <button type="button" className="btn secondary" onClick={handleReset}>필터 초기화</button>
                : <button type="button" className="btn secondary" onClick={retry}>다시 시도</button>}
            </Empty>
          )}
          {data?.items.length > 0 && (
            <>
              <div className={`product-grid product-grid--3${loading ? ' is-loading' : ''}`} aria-busy={loading}>
                {data.items.map((p) => (
                  <ProductCard key={p.id} product={p} to={productPath(p) + colorQuery} wished={isWished(p)} onToggleWish={toggleWish} />
                ))}
              </div>
              <Pager page={page} totalPages={data.totalPages} linkTo={(n) => ({ search: `?${nextParams({ page: n > 1 ? String(n) : '' })}` })} />
            </>
          )}
          {data?.items.length === 0 && data.total > 0 && (
            <Empty title="없는 페이지예요" desc="첫 페이지부터 다시 볼 수 있어요.">
              <button type="button" className="btn secondary" onClick={() => handleUpdate({})}>첫 페이지로</button>
            </Empty>
          )}
          {data?.total === 0 && (
            <Empty title={keyword ? `‘${keyword}’에 맞는 상품이 없어요` : '조건에 맞는 상품이 없어요'}
              desc={keyword ? '다른 말로 검색하거나, AI 검색에 원하는 분위기를 문장으로 말해 보세요.' : '필터를 줄이거나 초기화해 보세요.'}>
              <div className="actions" style={{ justifyContent: 'center' }}>
                {activeCount > 0 && <button type="button" className="btn secondary" onClick={handleReset}>필터 초기화</button>}
                {keyword && <Link className="btn" to="/ai" state={{ q: keyword }}>AI 검색으로 찾기</Link>}
              </div>
            </Empty>
          )}
        </section>
      </div>
    </div>
  )
}
