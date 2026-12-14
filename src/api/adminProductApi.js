import { saleStatusLabel } from '../data/sampleAdmin.js'
import { api } from './client.js'

// 상품군 번호 (API 명세에 정해진 값: 의류 1 · 가구 2). 하위 카테고리까지 함께 찾는다
const categoryIds = { clothes: 1, furniture: 2 }

const toProduct = (p) => ({
  productId: p.productId, name: p.productName, brand: p.brandName, group: p.productGroup, type: p.categoryName,
  price: p.basePrice, saleStatus: p.saleStatus, imageUrl: p.mainImageUrl,
  stock: p.totalStock, optionCount: p.optionCount, soldOutCount: p.soldOutOptionCount, updatedAt: p.updatedAt.slice(0, 10),
})

/** F-ADM-02 상품 목록 (최근 등록순). 판매 중지·삭제 상품도 나온다. keyword는 상품명·브랜드·태그·카테고리 */
export async function fetchAdminProducts({ status, category, keyword, page = 1, size = 20 }, options) {
  const p = await api.get('/admin/products', { ...options, params: { saleStatus: status, categoryId: categoryIds[category], keyword, page, size } })
  return { items: p.items.map(toProduct), totalPages: p.totalPages, total: p.totalElements }
}

/** 지금 검색 조건에서 판매 상태별 상품 수. 개수만 주는 API가 없어서 상태마다 1건씩 조회해 전체 개수를 읽는다 */
export async function fetchAdminProductCounts({ category, keyword }, options) {
  const statuses = Object.keys(saleStatusLabel)
  const pages = await Promise.all(statuses.map((status) => fetchAdminProducts({ status, category, keyword, size: 1 }, options)))
  return Object.fromEntries(statuses.map((status, i) => [status, pages[i].total]))
}

/** F-ADM-07 옵션별 재고 (삭제된 옵션만 빼고 판매 중지·품절 옵션까지) */
export async function fetchStockOptions({ productId }, options) {
  const list = await api.get(`/admin/products/${encodeURIComponent(productId)}/options`, options)
  return list.map((o) => ({ optionId: o.optionId, name: o.optionName, price: o.price, stock: o.stock, status: o.optionStatus }))
}

/**
 * F-ADM-07 재고 수정. expected는 화면에서 보던 재고로, 그사이 주문으로 바뀌었으면 409 STOCK_CHANGED.
 * 0이 되면 옵션이 품절, 품절에서 채우면 판매 중이 되고, 그 결과 상품도 품절 ↔ 판매 중으로 바뀔 수 있다
 */
export async function changeStock(optionId, stock, expected) {
  const r = await api.patch(`/admin/options/${optionId}/stock`, { stock, expectedStock: expected })
  return { stock: r.stock, status: r.optionStatus, productStatus: r.productSaleStatus }
}
