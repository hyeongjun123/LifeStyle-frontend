import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import MyHead from '../../components/MyHead.jsx'
import { Empty } from '../../components/ui.jsx'
import { findSampleOrder, sampleReviews, saveSampleReview } from '../../data/sampleMyPage.js'

// U-03 리뷰 관리 (F-REV-02 작성 · F-REV-03 수정 · F-REV-04 삭제).
// 본인의 배송 완료 주문 상품만, 주문 상품마다 한 건. 평점 1~5, 본문 10~1,000자(공백만은 안 됨), 사진 선택 최대 3장.
// 저장하거나 삭제하면 S-08 주문 상세로 돌아간다.
// API: 작성 POST /api/products/{productId}/reviews, 수정 PATCH /api/reviews/{id}, 삭제 DELETE /api/reviews/{id}
const MIN = 10
const MAX = 1000
const MAX_PHOTOS = 3
const ratingWords = ['', '별로예요', '그저 그래요', '괜찮아요', '좋아요', '최고예요']

function StarRating({ value, onChange, invalid }) {
  return (
    <fieldset className="star-rating" aria-describedby={invalid ? 'rv-rating-error' : undefined}>
      <legend className="form-label">평점 <span className="muted">(필수)</span></legend>
      <div className="stars">
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className={n <= value ? 'on' : ''}>
            <input type="radio" name="rating" value={n} checked={value === n} onChange={() => onChange(n)} className="sr" />
            <span aria-hidden="true">★</span>
            <span className="sr">{n}점 · {ratingWords[n]}</span>
          </label>
        ))}
        <span className="star-word" aria-hidden="true">{value ? `${value}점 · ${ratingWords[value]}` : '별을 눌러 평점을 골라 주세요'}</span>
      </div>
    </fieldset>
  )
}

export default function ReviewPage() {
  const { orderId, orderItemId } = useParams()
  const navigate = useNavigate()
  const order = findSampleOrder(orderId)
  const item = order?.items.find((i) => String(i.orderItemId) === orderItemId)
  const existing = item ? sampleReviews[item.orderItemId] : undefined

  const [rating, setRating] = useState(existing?.rating ?? 0)
  const [content, setContent] = useState(existing?.content ?? '')
  const [photos, setPhotos] = useState(existing?.images ?? []) // { id, url, name }
  const [errors, setErrors] = useState({})

  // 미리보기용으로 만든 주소는 사진을 빼거나 화면을 떠날 때 정리
  const localUrls = useRef(new Set())
  useEffect(() => {
    const urls = localUrls.current
    return () => urls.forEach((u) => URL.revokeObjectURL(u))
  }, [])

  if (!order || !item) {
    return (
      <Empty title="주문 상품을 찾을 수 없어요" desc="본인 주문의 상품에만 리뷰를 쓸 수 있어요.">
        <Link className="btn secondary" to="/orders">주문 내역으로</Link>
      </Empty>
    )
  }
  if (order.status !== 'DELIVERED') {
    return (
      <Empty title="아직 리뷰를 쓸 수 없어요" desc="배송이 완료된 상품에만 리뷰를 쓸 수 있어요.">
        <Link className="btn secondary" to={`/orders/${order.orderId}`}>주문 상세로</Link>
      </Empty>
    )
  }

  const back = (message) => navigate(`/orders/${order.orderId}`, { replace: true, state: { message } })
  const addPhotos = (e) => {
    const files = [...e.target.files].filter((f) => f.type.startsWith('image/'))
    e.target.value = ''
    const room = MAX_PHOTOS - photos.length
    if (files.length > room) setErrors((x) => ({ ...x, photos: `사진은 최대 ${MAX_PHOTOS}장까지 올릴 수 있어요.` }))
    else setErrors((x) => ({ ...x, photos: undefined }))
    const added = files.slice(0, room).map((f) => ({ id: `${f.name}-${f.lastModified}`, url: URL.createObjectURL(f), name: f.name, local: true }))
    added.forEach((a) => localUrls.current.add(a.url))
    setPhotos((p) => [...p, ...added])
  }
  const removePhoto = (photo) => {
    if (photo.local) { URL.revokeObjectURL(photo.url); localUrls.current.delete(photo.url) }
    setPhotos((p) => p.filter((x) => x.id !== photo.id))
    setErrors((x) => ({ ...x, photos: undefined }))
  }

  const submit = (e) => {
    e.preventDefault()
    const found = {}
    if (!rating) found.rating = '평점을 골라 주세요.'
    const len = content.trim().length
    if (len < MIN) found.content = `리뷰는 ${MIN}자 이상 적어 주세요. (지금 ${len}자)`
    else if (content.length > MAX) found.content = `리뷰는 ${MAX.toLocaleString()}자까지 쓸 수 있어요.`
    setErrors(found)
    if (found.rating || found.content) return
    // TODO: 작성은 POST, 수정은 PATCH (multipart: 글 + 남길 사진 ID + 새 사진)
    saveSampleReview(item.orderItemId, { reviewId: existing?.reviewId ?? Date.now(), rating, content: content.trim(), images: photos.map(({ local: _local, ...p }) => p) })
    back(existing ? '리뷰를 수정했어요.' : '리뷰를 등록했어요. 소중한 후기 고마워요.')
  }
  const remove = () => {
    if (!window.confirm('리뷰를 삭제할까요? 삭제한 리뷰는 되돌릴 수 없어요. 같은 상품에 다시 쓸 수는 있어요.')) return
    saveSampleReview(item.orderItemId, null)
    back('리뷰를 삭제했어요.')
  }

  const len = content.trim().length
  return (
    <div className="my-sub">
      <Link className="back-link" to={`/orders/${order.orderId}`}>← 주문 상세</Link>
      <MyHead eyebrow="Review" title={existing ? '리뷰 수정' : '리뷰 쓰기'} desc="실제로 받아 본 느낌을 솔직하게 남겨 주세요. 다른 분들이 고를 때 큰 도움이 돼요." />

      <div className="review-product">
        <img src={item.product.imageUrl} alt="" width="72" height="72" />
        <div>
          <p className="od-item-name">{item.product.name}</p>
          <p className="muted">{item.option} · {item.quantity}개 · 주문번호 {order.orderId}</p>
        </div>
      </div>

      <form className="my-card my-form-card" onSubmit={submit} noValidate>
        <StarRating value={rating} onChange={(n) => { setRating(n); setErrors((x) => ({ ...x, rating: undefined })) }} invalid={Boolean(errors.rating)} />
        {errors.rating && <p id="rv-rating-error" className="field-error" role="alert">{errors.rating}</p>}

        <div className={`form-field${errors.content ? ' has-error' : ''}`}>
          <label htmlFor="rv-content">리뷰 내용 <span className="muted">(필수, {MIN}~{MAX.toLocaleString()}자)</span></label>
          <textarea id="rv-content" rows={7} value={content} maxLength={MAX}
            placeholder="사이즈·핏, 소재, 색감, 조립·배치 후기 등을 적어 주세요."
            aria-invalid={Boolean(errors.content)} aria-describedby="rv-count rv-content-error"
            onChange={(e) => setContent(e.target.value)} />
          <p id="rv-count" className={`field-hint count-hint${len > 0 && len < MIN ? ' is-short' : ''}`}>{len.toLocaleString()} / {MAX.toLocaleString()}</p>
          {errors.content && <p id="rv-content-error" className="field-error" role="alert">{errors.content}</p>}
        </div>

        <div className="form-field">
          <span className="form-label">사진 <span className="muted">(선택, 최대 {MAX_PHOTOS}장)</span></span>
          <ul className="photo-list">
            {photos.map((p) => (
              <li key={p.id}>
                <img src={p.url} alt={`올린 사진 ${p.name}`} />
                <button type="button" aria-label={`${p.name} 사진 빼기`} onClick={() => removePhoto(p)}>×</button>
              </li>
            ))}
            {photos.length < MAX_PHOTOS && (
              <li>
                <label className="photo-add">
                  <input type="file" accept="image/*" multiple className="sr" onChange={addPhotos} />
                  <span aria-hidden="true">+</span>
                  <span className="photo-add-text">사진 추가 {photos.length}/{MAX_PHOTOS}</span>
                </label>
              </li>
            )}
          </ul>
          {errors.photos && <p className="field-error" role="alert">{errors.photos}</p>}
        </div>

        <div className="my-actions">
          {existing && <button type="button" className="link review-delete" onClick={remove}>리뷰 삭제</button>}
          <Link className="btn secondary" to={`/orders/${order.orderId}`}>취소</Link>
          <button type="submit" className="btn">{existing ? '수정 저장' : '리뷰 등록'}</button>
        </div>
      </form>
    </div>
  )
}
