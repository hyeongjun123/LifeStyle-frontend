import { api } from './client.js'

export const REVIEW_PAGE_SIZE = 10

/** F-REV-01 상품의 리뷰 목록. sort는 latest | rating, 탈퇴 회원의 이름은 서버가 가려서 준다. */
export async function fetchReviews({ productId, sort, page }, options) {
  const result = await api.get(`/products/${productId}/reviews`, { ...options, params: { sort, page, size: REVIEW_PAGE_SIZE } })
  return {
    items: result.items.map((r) => ({
      reviewId: r.reviewId, rating: r.rating, content: r.content, author: r.writerNickname,
      option: r.optionName, date: r.createdAt.slice(0, 10), edited: r.edited,
      images: r.images.map((i) => ({ id: i.reviewImageId, url: i.imageUrl })),
    })),
    totalPages: result.totalPages,
  }
}
