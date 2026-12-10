import { useRef, useState } from 'react'
import { Empty } from '../common/Empty.jsx'
import { Pager } from '../common/Pager.jsx'
import { RatingStars } from './RatingStars.jsx'
import { fetchReviews } from '../../api/reviewApi.js'
import { useRequest } from '../../hooks/useRequest.js'
import { formatDate } from '../../utils/format.js'

const noReviews = () => ({ items: [], totalPages: 0 })

function ReviewList({ reviews }) {
  return (
    <ul className="pd-reviews">
      {reviews.map((r) => (
        <li key={r.reviewId}>
          <div className="pd-review-meta">
            <span className="stars-small" role="img" aria-label={`평점 ${r.rating}점`}>{'★'.repeat(r.rating)}</span>
            <span>{r.author}</span>
            {r.option && <span className="muted">구매 옵션 {r.option}</span>}
            <span className="muted">{formatDate(r.date)}{r.edited && ' · 수정됨'}</span>
          </div>
          <p>{r.content}</p>
          {r.images?.length > 0 && (
            <ul className="pd-review-photos" aria-label="리뷰 사진">
              {r.images.map((image, i) => (
                <li key={image.id}>
                  <a href={image.url} target="_blank" rel="noreferrer">
                    <img src={image.url} alt={`리뷰 사진 ${i + 1} 크게 보기`} width="96" height="96" loading="lazy" />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ul>
  )
}

function ServerReviews({ productId, sort, onPageChange }) {
  const [page, setPage] = useState(1)
  const { data, error, loading, retry } = useRequest({ productId, sort, page }, fetchReviews, noReviews)
  const handleSelect = (n) => { setPage(n); onPageChange() }

  if (error && !loading) {
    return (
      <Empty title="리뷰를 불러오지 못했어요" desc="잠시 후 다시 시도해 주세요.">
        <button type="button" className="btn secondary" onClick={retry}>다시 시도</button>
      </Empty>
    )
  }
  if (!data) return <p className="muted pd-more" role="status">리뷰를 불러오는 중이에요…</p>
  return (
    <div className={loading ? 'is-loading' : undefined} aria-busy={loading}>
      <ReviewList reviews={data.items} />
      <Pager page={page} totalPages={data.totalPages} label="리뷰 페이지" onSelect={handleSelect} />
    </div>
  )
}

function SampleReviews({ product, sort }) {
  const list = [...product.reviews].sort((a, b) => (sort === 'rating' ? b.rating - a.rating : b.date.localeCompare(a.date)))
  return (
    <>
      <ReviewList reviews={list} />
      {product.reviewCount > list.length && <p className="muted pd-more">샘플 화면이라 리뷰 {list.length}개만 보여 드려요.</p>}
    </>
  )
}

// 상품 상세의 리뷰 (F-REV-01). 샘플 상품은 reviews에 글이 들어 있고, 실제 상품은 null이라 서버에서 불러온다.
export function ProductReviews({ product }) {
  const [sort, setSort] = useState('latest')
  const topRef = useRef(null)
  if (product.reviewCount === 0) {
    return <p className="muted pd-empty">아직 리뷰가 없어요. 구매하고 배송을 받으면 주문 상세에서 첫 리뷰를 남길 수 있어요.</p>
  }
  return (
    <>
      <div className="pd-review-summary" ref={topRef}>
        <p className="pd-score"><strong>{product.rating.toFixed(1)}</strong><RatingStars value={product.rating} /></p>
        <p className="muted">리뷰 {product.reviewCount.toLocaleString()}개</p>
        <div className="segmented" role="group" aria-label="리뷰 정렬">
          <button type="button" aria-pressed={sort === 'latest'} onClick={() => setSort('latest')}>최신순</button>
          <button type="button" aria-pressed={sort === 'rating'} onClick={() => setSort('rating')}>평점순</button>
        </div>
      </div>
      {product.reviews
        ? <SampleReviews product={product} sort={sort} />
        : <ServerReviews key={sort} productId={product.id} sort={sort} onPageChange={() => topRef.current.scrollIntoView()} />}
    </>
  )
}
