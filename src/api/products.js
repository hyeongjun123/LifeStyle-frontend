import { api } from './client.js'

// 실측 항목 코드(tblMeasure.measureCode) → 화면 이름
const measureNames = {
  LENGTH: '총장', SHOULDER: '어깨너비', CHEST: '가슴단면', SLEEVE: '소매길이',
  WAIST: '허리단면', THIGH: '허벅지단면', RISE: '밑위', HEM: '밑단단면',
}

/** 서버의 상품 상세 응답을 상세 화면이 쓰는 모양으로 바꾼다 */
function toProduct(d) {
  const clothes = d.category?.categoryType !== 'FURNITURE'
  return {
    id: d.productId,
    name: d.productName,
    description: d.description ?? '',
    category: clothes ? 'clothes' : 'furniture',
    type: d.category?.categoryName ?? '',
    brand: d.brand?.brandName ?? 'FORM & ROOM',
    price: d.basePrice,
    saleStatus: d.saleStatus,
    color: d.colors.map((c) => c.colorName).join(', '),
    tags: d.tagGroups.flatMap((g) => g.tags.map((t) => t.tagName)),
    rating: d.averageRating,
    reviewCount: d.reviewCount,
    reviews: null, // 리뷰 목록 API(GET /api/products/{id}/reviews)가 아직 없다
    materials: d.materials.map((m) => [m.name, m.ratio]),
    features: [],
    measures: d.measures.map((m) => ({
      size: m.sizeName,
      items: m.items.map((i) => [measureNames[i.measureCode] ?? i.measureCode, i.measureValue]),
    })),
    // 고를 수 없는 옵션(품절·판매 중지)은 재고 0으로 다룬다. price는 추가 금액이 더해진 값이다.
    options: d.options.map((o) => ({
      optionId: o.optionId, label: o.optionName, size: o.sizeName,
      extraPrice: o.price - d.basePrice, stock: o.selectable ? o.stock : 0,
      widthMm: o.widthMm, depthMm: o.depthMm, heightMm: o.heightMm,
    })),
    images: d.images.filter((i) => i.imageType === 'MAIN' || i.imageType === 'DETAIL').map((i) => i.imageUrl),
    canTry: clothes ? d.fittingAvailable : d.placementAvailable,
    wished: d.wished,
  }
}

/** F-PRD-07·08 상품 상세. 없거나 삭제된 상품은 404 PRODUCT_NOT_FOUND */
export async function fetchProduct(productId, options) {
  return toProduct(await api.get(`/products/${productId}`, options))
}
