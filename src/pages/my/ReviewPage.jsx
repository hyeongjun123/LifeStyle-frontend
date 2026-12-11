import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { createReview, deleteReview, fetchReviewTarget, updateReview } from '../../api/reviewApi.js'
import { Empty } from '../../components/common/Empty.jsx'
import { LoadState } from '../../components/common/LoadState.jsx'
import { MyHead } from '../../components/common/MyHead.jsx'
import { StarRating } from '../../components/my/StarRating.jsx'
import { sampleReviewTarget, saveSampleReview } from '../../data/sampleMyPage.js'
import { useMemberRequest } from '../../hooks/useMemberRequest.js'
import { fileKey, IMAGE_TYPES, pickImages } from '../../utils/imageFile.js'
import { REVIEW_MAX, REVIEW_MIN, REVIEW_PHOTOS, reviewFailure, validateReview } from '../../utils/reviewRules.js'

// U-03 리뷰 관리 (F-REV-02 작성 · F-REV-03 수정 · F-REV-04 삭제).
// 본인의 배송 완료 주문 상품만, 주문 상품마다 한 건. 평점 1~5, 본문 10~1,000자(공백만은 안 됨), 사진 선택 최대 3장.
// 저장하거나 삭제하면 S-08 주문 상세로 돌아간다.
// API: 작성 POST /api/products/{productId}/reviews, 수정 PATCH /api/reviews/{id}, 삭제 DELETE /api/reviews/{id}
export default function ReviewPage() {
  const { orderId, orderItemId } = useParams()
  const request = useMemberRequest({ orderId, orderItemId }, fetchReviewTarget, sampleReviewTarget)
  if (request.loading || request.failed) return <div className="my-sub"><LoadState request={request} loading="리뷰를 쓸 상품을 불러오는 중이에요…" title="상품을 불러오지 못했어요" /></div>
  if (request.missing) {
    return (
      <Empty title="주문 상품을 찾을 수 없어요" desc="본인 주문의 상품에만 리뷰를 쓸 수 있어요.">
        <Link className="btn secondary" to="/orders">주문 내역으로</Link>
      </Empty>
    )
  }

  const { order, item, review } = request.data
  // 상품이 삭제되면 새로 쓸 수 없고, 이미 쓴 글도 불러올 수 없다
  const gone = item.review ? !review : !item.reviewable
  const delivered = order.status === 'DELIVERED'
  if (!delivered || gone) {
    return (
      <Empty title={delivered ? '리뷰를 쓸 수 없는 상품이에요' : '아직 리뷰를 쓸 수 없어요'}
        desc={delivered ? '판매가 끝나 없어진 상품이라 리뷰를 쓰거나 고칠 수 없어요.' : '배송이 완료된 상품에만 리뷰를 쓸 수 있어요.'}>
        <Link className="btn secondary" to={`/orders/${order.orderId}`}>주문 상세로</Link>
      </Empty>
    )
  }
  return <ReviewForm key={orderItemId} order={order} item={item} existing={review} />
}

function ReviewForm({ order, item, existing }) {
  const navigate = useNavigate()
  const [rating, setRating] = useState(existing?.rating ?? 0)
  const [content, setContent] = useState(existing?.content ?? '')
  // 이미 올린 사진은 { id, url }, 새로 고른 사진은 { id, url, name, file }
  const [photos, setPhotos] = useState(existing?.images ?? [])
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const sending = useRef(false) // 화면이 다시 그려지기 전에 또 눌러도 한 번만 보낸다

  // 미리보기용으로 만든 주소는 사진을 빼거나 화면을 떠날 때 정리
  const localUrls = useRef(new Set())
  useEffect(() => {
    const urls = localUrls.current
    return () => urls.forEach((u) => URL.revokeObjectURL(u))
  }, [])

  const back = (message) => navigate(`/orders/${order.orderId}`, { replace: true, state: { message } })
  const handleAddPhotos = (e) => {
    const files = [...e.target.files]
    e.target.value = ''
    const { images, message } = pickImages(files, photos.map((p) => p.id), REVIEW_PHOTOS - photos.length)
    setErrors((x) => ({ ...x, photos: message || undefined }))
    const added = images.map((f) => ({ id: fileKey(f), url: URL.createObjectURL(f), name: f.name, file: f }))
    added.forEach((a) => localUrls.current.add(a.url))
    setPhotos((p) => [...p, ...added])
  }
  const removePhoto = (photo) => {
    if (photo.file) { URL.revokeObjectURL(photo.url); localUrls.current.delete(photo.url) }
    setPhotos((p) => p.filter((x) => x.id !== photo.id))
    setErrors((x) => ({ ...x, photos: undefined }))
  }

  // 저장이나 삭제를 한 번만 보내고, 끝나면 주문 상세로 간다
  const send = async (work, message) => {
    if (sending.current) return
    sending.current = true
    setSubmitting(true)
    setErrors({})
    try {
      await work()
      back(message)
    } catch (error) {
      // 다른 창에서 이미 썼거나 지운 리뷰: 바뀐 상태를 주문 상세에서 보여 준다
      if (error.code === 'REVIEW_ALREADY_EXISTS') { back('이미 리뷰를 쓴 상품이에요.'); return }
      if (error.code === 'REVIEW_NOT_FOUND') { back('이미 삭제된 리뷰예요.'); return }
      setErrors(reviewFailure(error))
      sending.current = false
      setSubmitting(false)
    }
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const found = validateReview({ rating, content })
    setErrors(found)
    if (found.rating || found.content) return
    const text = content.trim()
    send(async () => {
      if (order.sample) {
        saveSampleReview(item.orderItemId, { reviewId: existing?.reviewId ?? Date.now(), rating, content: text, images: photos.map(({ file: _file, ...p }) => p) })
        localUrls.current.clear() // 저장한 사진은 샘플 리뷰에서 계속 보여 주므로 주소를 남긴다
        return
      }
      const images = photos.filter((p) => p.file).map((p) => p.file)
      if (existing) await updateReview(existing.reviewId, { rating, content: text, keepImageIds: photos.filter((p) => !p.file).map((p) => p.id), images })
      else await createReview(item.product.id, { orderItemId: item.orderItemId, rating, content: text, images })
    }, existing ? '리뷰를 수정했어요.' : '리뷰를 등록했어요. 소중한 후기 고마워요.')
  }
  const handleRemove = () => {
    if (!window.confirm('리뷰를 삭제할까요? 삭제한 리뷰는 되돌릴 수 없어요. 같은 상품에 다시 쓸 수는 있어요.')) return
    send(async () => {
      if (order.sample) saveSampleReview(item.orderItemId, null)
      else await deleteReview(existing.reviewId)
    }, '리뷰를 삭제했어요.')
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

      <form className="my-card my-form-card" onSubmit={handleSubmit} noValidate>
        <StarRating value={rating} onChange={(n) => { setRating(n); setErrors((x) => ({ ...x, rating: undefined })) }} invalid={Boolean(errors.rating)} />
        {errors.rating && <p id="rv-rating-error" className="field-error" role="alert">{errors.rating}</p>}

        <div className={`form-field${errors.content ? ' has-error' : ''}`}>
          <label htmlFor="rv-content">리뷰 내용 <span className="muted">(필수, {REVIEW_MIN}~{REVIEW_MAX.toLocaleString()}자)</span></label>
          <textarea id="rv-content" rows={7} value={content} maxLength={REVIEW_MAX}
            placeholder="사이즈·핏, 소재, 색감, 조립·배치 후기 등을 적어 주세요."
            aria-invalid={Boolean(errors.content)} aria-describedby="rv-count rv-content-error"
            onChange={(e) => setContent(e.target.value)} />
          <p id="rv-count" className={`field-hint count-hint${len > 0 && len < REVIEW_MIN ? ' is-short' : ''}`}>{len.toLocaleString()} / {REVIEW_MAX.toLocaleString()}</p>
          {errors.content && <p id="rv-content-error" className="field-error" role="alert">{errors.content}</p>}
        </div>

        <div className="form-field">
          <span className="form-label">사진 <span className="muted">(선택, 최대 {REVIEW_PHOTOS}장 · JPG·PNG·WEBP, 10MB 이하)</span></span>
          <ul className="photo-list">
            {photos.map((p, i) => (
              <li key={p.id}>
                <img src={p.url} alt={`리뷰 사진 ${i + 1}`} />
                <button type="button" aria-label={`사진 ${i + 1} 빼기`} onClick={() => removePhoto(p)}>×</button>
              </li>
            ))}
            {photos.length < REVIEW_PHOTOS && (
              <li>
                <label className="photo-add">
                  <input type="file" accept={IMAGE_TYPES.join(',')} multiple className="sr" onChange={handleAddPhotos} />
                  <span aria-hidden="true">+</span>
                  <span className="photo-add-text">사진 추가 {photos.length}/{REVIEW_PHOTOS}</span>
                </label>
              </li>
            )}
          </ul>
          {errors.photos && <p className="field-error" role="alert">{errors.photos}</p>}
        </div>

        {errors.form && <p className="field-error" role="alert">{errors.form}</p>}

        <div className="my-actions">
          {existing && <button type="button" className="link review-delete" disabled={submitting} onClick={handleRemove}>리뷰 삭제</button>}
          <Link className="btn secondary" to={`/orders/${order.orderId}`}>취소</Link>
          <button type="submit" className="btn" disabled={submitting}>{submitting ? '저장하는 중…' : existing ? '수정 저장' : '리뷰 등록'}</button>
        </div>
      </form>
    </div>
  )
}
