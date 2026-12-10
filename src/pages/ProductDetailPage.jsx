import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { fetchProduct } from '../api/products.js'
import { useAuth } from '../auth/AuthContext.jsx'
import { HeartIcon } from '../components/Icons.jsx'
import { Empty } from '../components/ui.jsx'
import { addSampleItem, MAX_QUANTITY } from '../data/sampleCart.js'
import { sampleWishIds } from '../data/sampleMyPage.js'
import { getSampleDetail } from '../data/sampleProductDetail.js'
import { categoryName, findSampleByNo } from '../data/sampleProducts.js'
import { formatDate, won } from '../utils/format.js'

// C-02 의류 상세 / F-02 가구 상세 (F-PRD-07 상세 · F-PRD-08 옵션 · F-REV-01 리뷰 · F-WIS-01·03 찜 · F-CRT-01 담기).
// 옵션·수량을 고른 뒤 장바구니 담기 → S-04, 바로 구매 → S-05 주문서. 비회원은 로그인(A-01) 후 이 화면으로 돌아온다.
// API: GET /api/products/{productId}. 찜·장바구니·가상 피팅·리뷰 목록은 아직 샘플이라 같은 샘플 상품(sampleId)으로 이어 준다.
// 품절 상품·옵션은 구매와 담기를 막는다. 의류는 가상 피팅, 가구는 가구 배치(추가 기능) 진입 버튼.

function Stars({ value }) {
  const full = Math.round(value)
  return <span className="stars-read" aria-hidden="true">{'★'.repeat(full)}<span>{'★'.repeat(5 - full)}</span></span>
}

function Gallery({ images, name, badge }) {
  const [current, setCurrent] = useState(0)
  return (
    <div className="pd-gallery">
      <div className="pd-main-image">
        <img src={images[current]} alt={`${name} 사진 ${current + 1}`} />
        {badge && <span className="sold-out">{badge}</span>}
      </div>
      {images.length > 1 && (
        <ul className="pd-thumbs" aria-label="상품 사진 고르기">
          {images.map((src, i) => (
            <li key={src}>
              <button type="button" aria-pressed={current === i} aria-label={`사진 ${i + 1} 보기`} onClick={() => setCurrent(i)}>
                <img src={src} alt="" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function Reviews({ product }) {
  const [sort, setSort] = useState('latest')
  const list = [...(product.reviews ?? [])].sort((a, b) => (sort === 'rating' ? b.rating - a.rating : b.date.localeCompare(a.date)))
  if (product.reviewCount === 0) {
    return <p className="muted pd-empty">아직 리뷰가 없어요. 구매하고 배송을 받으면 주문 상세에서 첫 리뷰를 남길 수 있어요.</p>
  }
  return (
    <>
      <div className="pd-review-summary">
        <p className="pd-score"><strong>{product.rating.toFixed(1)}</strong><Stars value={product.rating} /></p>
        <p className="muted">리뷰 {product.reviewCount.toLocaleString()}개</p>
        {product.reviews && (
          <div className="segmented" role="group" aria-label="리뷰 정렬">
            <button type="button" aria-pressed={sort === 'latest'} onClick={() => setSort('latest')}>최신순</button>
            <button type="button" aria-pressed={sort === 'rating'} onClick={() => setSort('rating')}>평점순</button>
          </div>
        )}
      </div>
      <ul className="pd-reviews">
        {list.map((r) => (
          <li key={r.reviewId}>
            <div className="pd-review-meta">
              <span className="stars-small" aria-label={`평점 ${r.rating}점`}>{'★'.repeat(r.rating)}</span>
              <span>{r.author}</span>
              {r.size && <span className="muted">구매 사이즈 {r.size}</span>}
              <span className="muted">{formatDate(r.date)}</span>
            </div>
            <p>{r.content}</p>
          </li>
        ))}
      </ul>
      {!product.reviews && <p className="muted pd-more">리뷰 글은 준비 중이에요. 지금은 평점과 개수만 볼 수 있어요.</p>}
      {product.reviews && product.reviewCount > list.length && <p className="muted pd-more">샘플 화면이라 리뷰 {list.length}개만 보여 드려요.</p>}
    </>
  )
}

// 개발 중 백엔드가 꺼져 있을 때만 샘플로 대신한다 (502 = 개발 서버 프록시가 백엔드에 연결하지 못함)
const backendOff = (error) => import.meta.env.DEV && (error.status === 0 || error.status === 502)

const fromSample = (id) => {
  const d = id && getSampleDetail(id)
  return d ? { ...d, sampleId: d.id } : null
}

// 실제 상품에 아직 샘플인 기능을 이어 줄 샘플 id를 붙인다. 이름까지 같아야 같은 상품으로 본다.
async function loadProduct(productId, signal) {
  const product = await fetchProduct(productId, { signal })
  const sample = findSampleByNo(productId)
  return { ...product, sampleId: sample?.name === product.name ? sample.id : null }
}

function ProductRoute({ productId }) {
  const isNumber = /^\d+$/.test(productId)
  // 숫자가 아닌 주소는 관리자 샘플에서 새로 만든 상품이다
  const [state, setState] = useState(() => (isNumber ? { status: 'loading' } : { status: 'ready', product: fromSample(productId) }))
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!isNumber) return undefined
    const controller = new AbortController()
    loadProduct(productId, controller.signal)
      .then((product) => setState({ status: 'ready', product }))
      .catch((error) => {
        if (controller.signal.aborted) return
        if (error.status === 404) setState({ status: 'ready', product: null })
        else if (backendOff(error)) setState({ status: 'ready', product: fromSample(findSampleByNo(productId)?.id), offline: true })
        else setState({ status: 'error' })
      })
    return () => controller.abort()
  }, [productId, isNumber, attempt])

  if (state.status === 'loading') return <div className="cart-page pd-page"><p className="muted pd-loading" role="status">상품을 불러오는 중이에요…</p></div>
  if (state.status === 'error') {
    return (
      <div className="cart-page">
        <Empty title="상품을 불러오지 못했어요" desc="잠시 후 다시 시도해 주세요.">
          <button type="button" className="btn secondary" onClick={() => { setState({ status: 'loading' }); setAttempt((n) => n + 1) }}>다시 시도</button>
        </Empty>
      </div>
    )
  }
  return <ProductDetail product={state.product} offline={state.offline} />
}

// 다른 상품으로 바꾸면 고른 옵션·수량을 새로 시작한다
export default function ProductDetailPage() {
  const { productId } = useParams()
  return <ProductRoute key={productId} productId={productId} />
}

function ProductDetail({ product, offline }) {
  const navigate = useNavigate()
  const location = useLocation()
  const { isMember } = useAuth()

  const single = product?.options.length === 1
  const [optionId, setOptionId] = useState(single ? product.options[0].optionId : '')
  const [quantity, setQuantity] = useState(1)
  const [wishedRaw, setWished] = useState(() => Boolean(product?.wished) || sampleWishIds.includes(product?.sampleId))
  const [message, setMessage] = useState('')

  if (!product) {
    return (
      <div className="cart-page">
        <Empty title="상품을 찾을 수 없어요" desc="판매가 끝났거나 주소가 잘못됐어요.">
          <Link className="btn secondary" to="/list/all">상품 보러 가기</Link>
        </Empty>
      </div>
    )
  }

  const clothes = product.category === 'clothes'
  const wished = isMember && wishedRaw // 비회원은 찜 상태를 보여 주지 않는다
  const option = product.options.find((o) => o.optionId === optionId)
  const stopped = product.saleStatus === 'STOPPED'
  const soldOut = product.saleStatus !== 'ON_SALE' || product.options.every((o) => o.stock === 0)
  const maxQty = option ? Math.min(MAX_QUANTITY, option.stock) : MAX_QUANTITY
  const price = product.price + (option?.extraPrice ?? 0)
  const from = location.pathname

  const requireLogin = () => { navigate('/login', { state: { from } }); return false }
  const checkReady = () => {
    if (!isMember) return requireLogin()
    if (!option) { setMessage(clothes ? '사이즈를 골라 주세요.' : '옵션을 골라 주세요.'); return false }
    if (!product.sampleId) { setMessage('이 상품은 아직 담거나 살 수 없어요. 장바구니가 실제 상품과 연결되면 쓸 수 있어요.'); return false }
    return true
  }
  const addToCart = () => {
    if (!checkReady()) return
    const ok = addSampleItem({ productId: product.sampleId, option: option.label, extraPrice: option.extraPrice, quantity, stock: option.stock })
    if (!ok) { setMessage(`장바구니에 담긴 수량까지 합치면 재고(${option.stock}개)를 넘어요.`); return }
    navigate('/cart')
  }
  const buyNow = () => {
    if (!checkReady()) return
    // 바로 구매는 장바구니를 바꾸지 않고 같은 주문서로 간다 (path DIRECT)
    navigate('/checkout', { state: { direct: [{ productId: product.sampleId, option: option.label, extraPrice: option.extraPrice, quantity, stock: option.stock }] } })
  }
  const toggleWish = () => { if (!isMember) { requireLogin(); return } setWished((w) => !w) }
  const changeQty = (n) => {
    if (n < 1) return
    if (n > maxQty) { setMessage(`재고가 ${maxQty}개 남아 있어요.`); return }
    setMessage('')
    setQuantity(n)
  }

  return (
    <div className="cart-page pd-page">
      {offline && <p className="notice">백엔드가 꺼져 있어서 샘플 상품을 보여 드려요. (개발할 때만 보이는 안내)</p>}
      <nav className="crumb" aria-label="현재 위치">
        <Link to="/">홈</Link> / <Link to={`/list/${product.category}`}>{categoryName[product.category]}</Link> / {product.type}
      </nav>

      <div className="pd-top">
        <Gallery images={product.images} name={product.name} badge={stopped ? '판매 중지' : soldOut ? '품절' : ''} />

        <section className="pd-info" aria-labelledby="pd-title">
          <p className="product-type">{product.brand} · {product.type}</p>
          <h1 id="pd-title">{product.name}</h1>
          <p className="pd-rating">
            {product.reviewCount > 0
              ? <><Stars value={product.rating} /> {product.rating.toFixed(1)} <a href="#pd-reviews-title">리뷰 {product.reviewCount}개</a></>
              : <span className="muted">아직 리뷰가 없어요</span>}
          </p>
          <p className="pd-price">{won(price)}</p>
          {product.tags?.length > 0 && <ul className="product-tags" aria-label="상품 태그">{product.tags.map((t) => <li key={t}>#{t}</li>)}</ul>}

          <div className="pd-options">
            {clothes && <p className="pd-row"><span className="muted">색상</span> {product.color}</p>}
            {!single && (
              <fieldset className="pd-option-set">
                <legend>{clothes ? '사이즈' : '옵션'}</legend>
                <div className={clothes ? 'size-grid' : 'option-list'}>
                  {product.options.map((o) => (
                    <label key={o.optionId} className={`option-chip${o.stock === 0 ? ' is-out' : ''}`}>
                      <input type="radio" name="option" value={o.optionId} className="sr" disabled={o.stock === 0}
                        checked={optionId === o.optionId} onChange={() => { setOptionId(o.optionId); setQuantity(1); setMessage('') }} />
                      <span>{clothes ? o.size : o.label}</span>
                      {!clothes && o.extraPrice > 0 && <span className="muted"> +{won(o.extraPrice)}</span>}
                      {o.stock === 0 ? <span className="option-state">품절</span> : o.stock <= 3 && <span className="option-state low">{o.stock}개 남음</span>}
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
            {!clothes && option && (
              <p className="pd-row"><span className="muted">크기</span> 가로 {option.widthMm} × 깊이 {option.depthMm} × 높이 {option.heightMm} mm</p>
            )}
            {!soldOut && (
              <div className="pd-row pd-qty">
                <span className="muted">수량</span>
                <div className="qty" role="group" aria-label="수량">
                  <button type="button" aria-label="수량 하나 줄이기" disabled={quantity <= 1} onClick={() => changeQty(quantity - 1)}>−</button>
                  <input type="number" min="1" max={maxQty} aria-label="수량" value={quantity}
                    onChange={(e) => { const n = Number.parseInt(e.target.value, 10); if (!Number.isNaN(n)) changeQty(Math.max(1, n)) }} />
                  <button type="button" aria-label="수량 하나 늘리기" onClick={() => changeQty(quantity + 1)}>+</button>
                </div>
              </div>
            )}
          </div>

          {message && <p className="field-error pd-message" role="alert">{message}</p>}

          <div className="pd-total">
            <span>총 상품 금액</span>
            <strong>{won(price * quantity)}</strong>
          </div>

          {soldOut ? (
            <p className="notice pd-soldout">{stopped ? '지금은 판매하지 않는 상품이에요.' : '품절된 상품이에요. 찜해 두면 찜 목록에서 다시 확인할 수 있어요.'}</p>
          ) : (
            <div className="pd-buttons">
              <button type="button" className="btn secondary" onClick={addToCart}>장바구니 담기</button>
              <button type="button" className="btn" onClick={buyNow}>바로 구매</button>
            </div>
          )}
          <div className="pd-sub-actions">
            <button type="button" className="pd-wish" aria-pressed={wished} onClick={toggleWish}>
              <HeartIcon size={20} filled={wished} /> {wished ? '찜한 상품' : '찜하기'}
            </button>
            {product.canTry && product.sampleId && (
              <Link className="pd-try" to={clothes ? `/fitting/${product.sampleId}` : `/placement/${product.sampleId}`}>
                {clothes ? '가상 피팅으로 입어 보기 →' : '내 방에 놓아 보기 →'}
              </Link>
            )}
          </div>
          <p className="muted pd-ship">의류·가구 모두 무료 배송</p>
        </section>
      </div>

      <section className="pd-section" aria-labelledby="pd-detail-title">
        <h2 id="pd-detail-title">상품 정보</h2>
        <div className="pd-detail-grid">
          <div>
            <p className="pd-desc">{product.description}</p>
            {product.features.length > 0 && <ul className="pd-features">{product.features.map((f) => <li key={f}>{f}</li>)}</ul>}
          </div>
          <dl className="my-info">
            <div><dt>소재</dt><dd>{product.materials.map(([n, r]) => (r ? `${n} ${r}%` : n)).join(', ')}</dd></div>
            {clothes && <div><dt>색상</dt><dd>{product.color}</dd></div>}
            <div><dt>{clothes ? '사이즈' : '옵션'}</dt><dd>{product.options.map((o) => (clothes ? o.size : o.label)).join(' · ')}</dd></div>
            <div><dt>배송</dt><dd>무료 배송</dd></div>
          </dl>
        </div>

        {clothes ? (product.measures.length > 0 && (
          <div className="pd-table-wrap">
            <h3>사이즈별 실측 <span className="muted">(cm, 단면 기준)</span></h3>
            <table className="pd-table">
              <thead><tr><th scope="col">사이즈</th>{product.measures[0].items.map(([k]) => <th key={k} scope="col">{k}</th>)}</tr></thead>
              <tbody>
                {product.measures.map((m) => (
                  <tr key={m.size} className={option?.size === m.size ? 'is-current' : ''}>
                    <th scope="row">{m.size}</th>{m.items.map(([k, v]) => <td key={k}>{v}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )) : (
          <div className="pd-table-wrap">
            <h3>규격 <span className="muted">(mm)</span></h3>
            <table className="pd-table">
              <thead><tr><th scope="col">옵션</th><th scope="col">가로</th><th scope="col">깊이</th><th scope="col">높이</th></tr></thead>
              <tbody>
                {product.options.map((o) => (
                  <tr key={o.optionId} className={optionId === o.optionId && !single ? 'is-current' : ''}>
                    <th scope="row">{o.label}</th><td>{o.widthMm}</td><td>{o.depthMm}</td><td>{o.heightMm}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="pd-section" aria-labelledby="pd-reviews-title">
        <h2 id="pd-reviews-title">리뷰</h2>
        <Reviews product={product} />
      </section>
    </div>
  )
}
