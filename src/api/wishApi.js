import { api } from './client.js'
import { cardMaker, fetchCategories } from './productApi.js'

const PAGE_MAX = 100 // 서버가 한 번에 주는 최대 개수

/** F-WIS-02 찜 목록 (최신순). 삭제된 상품은 서버가 빼고, 품절·판매 중지 상품은 표시해서 보여 준다 */
export async function fetchWishlist({ page = 1, size = 24 }, options) {
  const [roots, result] = await Promise.all([fetchCategories(), api.get('/wishlist', { ...options, params: { page, size } })])
  const toCard = cardMaker(roots)
  return {
    items: result.items.map(({ product, saleStatus }) => ({
      ...toCard(product),
      soldOut: product.soldOut || saleStatus !== 'ON_SALE',
      blockedLabel: saleStatus === 'STOPPED' ? '판매 중지' : undefined,
    })),
    total: result.totalElements, totalPages: result.totalPages,
  }
}

/** 찜한 상품 번호 전부 (최신순). 하트 표시와 개수에 쓴다 */
export async function fetchWishIds() {
  const ids = []
  for (let page = 1, totalPages = 1; page <= totalPages; page += 1) {
    const result = await api.get('/wishlist', { params: { page, size: PAGE_MAX } })
    ids.push(...result.items.map((i) => i.product.productId))
    totalPages = result.totalPages
  }
  return ids
}

/** F-WIS-01·03 찜 등록과 해제. 이미 그 상태여도 성공한다. 없거나 삭제된 상품을 찜하면 404 */
export const saveWish = (productId, wished) => (wished ? api.post(`/wishlist/${productId}`) : api.delete(`/wishlist/${productId}`))
