import { api } from './client.js'
import { fetchOrder } from './orderApi.js'

export const REVIEW_PAGE_SIZE = 10

const toReview = (r) => ({
  reviewId: r.reviewId, rating: r.rating, content: r.content, author: r.writerNickname,
  option: r.optionName, date: r.createdAt.slice(0, 10), edited: r.edited,
  images: r.images.map((i) => ({ id: i.reviewImageId, url: i.imageUrl })),
})

/** F-REV-01 상품의 리뷰 목록. sort는 latest | rating, 탈퇴 회원의 이름은 서버가 가려서 준다. */
export async function fetchReviews({ productId, sort, page, size = REVIEW_PAGE_SIZE }, options) {
  const result = await api.get(`/products/${productId}/reviews`, { ...options, params: { sort, page, size } })
  return { items: result.items.map(toReview), totalPages: result.totalPages }
}

// 리뷰 하나만 조회하는 API가 없어서 상품의 리뷰 목록에서 찾는다. 삭제된 상품이면(404) 찾을 수 없다
async function findReview(productId, reviewId, options) {
  if (!productId) return null
  try {
    for (let page = 1, totalPages = 1; page <= totalPages; page += 1) {
      const result = await fetchReviews({ productId, sort: 'latest', page, size: 100 }, options)
      const found = result.items.find((r) => r.reviewId === reviewId)
      if (found) return found
      totalPages = result.totalPages
    }
  } catch (error) {
    if (error.status !== 404) throw error
  }
  return null
}

/** 리뷰 쓰기 화면에 필요한 것: 주문, 주문 상품, 이미 쓴 리뷰(없으면 null). 주문에 없는 상품이면 null */
export async function fetchReviewTarget({ orderId, orderItemId }, options) {
  const order = await fetchOrder({ orderId }, options)
  const item = order.items.find((i) => String(i.orderItemId) === orderItemId)
  if (!item) return null
  const review = item.review ? await findReview(item.product.id, item.review.reviewId, options) : null
  return { order, item, review: review && { ...review, content: review.content.replaceAll('\r\n', '\n') } }
}

// 사진이 있어서 JSON 대신 FormData로 보낸다. 배열은 같은 이름으로 여러 번 넣는다
function toForm(values) {
  const form = new FormData()
  for (const [name, value] of Object.entries(values)) {
    for (const v of Array.isArray(value) ? value : [value]) form.append(name, v)
  }
  return form
}

/** F-REV-02 작성. 배송 완료된 내 주문 상품에 한 번만. images는 새 사진 파일 (최대 3장) */
export const createReview = (productId, { orderItemId, rating, content, images }) =>
  api.post(`/products/${productId}/reviews`, toForm({ orderItemId, rating, content, images }))

/** F-REV-03 수정. keepImageIds에 없는 기존 사진은 서버가 지운다 */
export const updateReview = (reviewId, { rating, content, keepImageIds, images }) =>
  api.patch(`/reviews/${reviewId}`, toForm({ rating, content, keepImageIds, images }))

/** F-REV-04 삭제. 사진까지 지우고, 같은 주문 상품에 다시 쓸 수 있다 */
export const deleteReview = (reviewId) => api.delete(`/reviews/${reviewId}`)
