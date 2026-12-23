import { api } from './client.js'

// 실측 항목 코드(tblMeasure.measureCode) → 화면 이름
const measureNames = {
  LENGTH: '총장', SHOULDER: '어깨너비', CHEST: '가슴단면', SLEEVE: '소매길이',
  WAIST: '허리단면', THIGH: '허벅지단면', RISE: '밑위', HEM: '밑단단면',
}

/** 서버의 상품 상세 응답을 상세 화면이 쓰는 모양으로 바꾼다 */
function toProduct(d) {
  const clothes = d.category?.categoryType !== 'FURNITURE'
  const photos = d.images.filter((i) => i.imageType === 'MAIN' || i.imageType === 'DETAIL')
  const photoOf = (c) => photos.find((i) => i.productColorId && i.productColorId === c.productColorId)?.imageUrl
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
    reviews: null, // 리뷰 글은 리뷰 영역이 reviewApi로 따로 불러온다
    materials: d.materials.map((m) => [m.name, m.ratio]),
    features: [],
    measures: d.measures.map((m) => ({
      size: m.sizeName,
      items: m.items.map((i) => [measureNames[i.measureCode] ?? i.measureCode, i.measureValue]),
    })),
    // 고를 수 없는 옵션(품절·판매 중지)은 재고 0으로 다룬다. price는 추가 금액이 더해진 값이다.
    options: d.options.map((o) => ({
      optionId: o.optionId, label: o.optionName, color: o.color, size: o.sizeName,
      extraPrice: o.price - d.basePrice, stock: o.selectable ? o.stock : 0,
      widthMm: o.widthMm, depthMm: o.depthMm, heightMm: o.heightMm,
    })),
    images: [...new Set(photos.map((i) => i.imageUrl))], // 대표 사진이 색상 사진으로 한 번 더 오기도 한다
    colorImages: Object.fromEntries(d.colors.map((c) => [c.colorName, photoOf(c)]).filter(([, url]) => url)), // 색상 이름 → 사진
    canTry: clothes ? d.fittingAvailable : d.placementAvailable,
    wished: d.wished,
  }
}

/** F-PRD-07·08 상품 상세. 없거나 삭제된 상품은 404 PRODUCT_NOT_FOUND */
export async function fetchProduct(productId, options) {
  return toProduct(await api.get(`/products/${productId}`, options))
}

// 카테고리는 거의 바뀌지 않으므로 한 번만 불러온다 (실패하면 다음에 다시 시도)
let categoriesRequest = null
export function fetchCategories() {
  categoriesRequest ??= api.get('/categories').catch((error) => { categoriesRequest = null; throw error })
  return categoriesRequest
}

const rootTypes = { clothes: 'CLOTHING', furniture: 'FURNITURE' }
const rootsOf = (roots, category) => (category === 'all' ? roots : roots.filter((c) => c.categoryType === rootTypes[category]))

/** 목록·메인 응답의 상품을 상품 카드가 쓰는 모양으로 바꾸는 함수를 만든다. 종류 이름은 카테고리 트리에서 찾는다. */
export function cardMaker(roots) {
  const typeNames = new Map(roots.flatMap((c) => [c, ...c.children]).map((c) => [c.categoryId, c.categoryName]))
  return (p) => ({
    id: p.productId, name: p.productName, brand: p.brandName ?? '', type: typeNames.get(p.categoryId) ?? '', price: p.basePrice,
    imageUrl: p.mainImageUrl, rating: p.averageRating, reviewCount: p.reviewCount, soldOut: p.soldOut,
    tags: p.tags ?? [], // 목록 응답에 태그가 추가되면 카드에 나온다
  })
}

/** F-PRD-01 메인의 신상품과 인기 상품 (8개씩) */
export async function fetchMain(_query, options) {
  const main = await api.get('/main', options)
  const toCard = cardMaker(main.categories)
  return { newProducts: main.newProducts.map(toCard), popularProducts: main.popularProducts.map(toCard) }
}

/**
 * F-PRD-05 목록 화면의 필터 선택지. category는 all | clothes | furniture.
 * 고른 값은 주소에 담기므로 번호를 글자로 바꾼다. 가구는 사이즈가 빈 배열이다.
 */
export async function fetchFilterOptions({ category }, options) {
  const categoryId = category === 'all' ? null : rootsOf(await fetchCategories(), category)[0]?.categoryId
  const result = await api.get('/filters', { ...options, params: { categoryId } })
  return {
    brands: result.brands.map((b) => ({ value: String(b.brandId), label: b.brandName })),
    sizes: result.sizes.map((s) => ({ value: String(s.sizeId), label: s.sizeName })),
    materials: result.materials.map((m) => ({ value: String(m.materialId), label: m.materialName })),
    colors: result.colors,
  }
}

/**
 * F-PRD-02~06 상품 목록·검색·필터·정렬.
 * category는 all | clothes | furniture, type은 하위 카테고리 이름들(['셔츠', '소파'] …). 나머지는 API 쿼리와 같은 이름이다.
 * type·brandId·color·sizeId·materialId는 여러 개를 배열로 받아 같은 이름으로 반복해 보낸다 (그중 하나라도 맞으면 나온다).
 * 판매 중지·삭제 상품은 서버가 뺀다.
 */
export async function fetchProducts({ category, type = [], ...conditions }, options) {
  const roots = await fetchCategories()
  const shown = rootsOf(roots, category)
  const children = shown.flatMap((c) => c.children)
  const picked = children.filter((c) => type.includes(c.categoryName)).map((c) => c.categoryId)
  const categoryId = picked.length ? picked : category === 'all' ? null : shown[0]?.categoryId

  const result = await api.get('/products', { ...options, params: { ...conditions, categoryId } })
  return {
    items: result.items.map(cardMaker(roots)),
    total: result.totalElements,
    totalPages: result.totalPages,
    types: children.map((c) => c.categoryName),
  }
}
