import { useState } from 'react'
import { RatingStars } from './RatingStars.jsx'
import { formatDate } from '../../utils/format.js'

export function ProductReviews({ product }) {
  const [sort, setSort] = useState('latest')
  const list = [...(product.reviews ?? [])].sort((a, b) => (sort === 'rating' ? b.rating - a.rating : b.date.localeCompare(a.date)))
  if (product.reviewCount === 0) {
    return <p className="muted pd-empty">아직 리뷰가 없어요. 구매하고 배송을 받으면 주문 상세에서 첫 리뷰를 남길 수 있어요.</p>
  }
  return (
    <>
      <div className="pd-review-summary">
        <p className="pd-score"><strong>{product.rating.toFixed(1)}</strong><RatingStars value={product.rating} /></p>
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
