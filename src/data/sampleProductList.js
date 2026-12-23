// 개발 중 백엔드가 꺼져 있을 때 목록 화면이 쓰는 대역. GET /api/products, /api/categories와 같은 조건을 받고 같은 모양으로 돌려준다.
import { sampleBrandName, sampleMaterialName, sampleSizeName } from './sampleFilterOptions.js'
import { getSampleDetail } from './sampleProductDetail.js'
import { categoryName, sampleProducts, subCategories } from './sampleProducts.js'

const sampleTypes = (category) =>
  (category === 'all' ? [...subCategories.clothes, ...subCategories.furniture] : subCategories[category]).map((c) => c.name)

const inRange = (value, min, max) => (!min || value >= Number(min)) && (!max || value <= Number(max))

// 배열로 받는 조건: 비어 있으면 통과, 아니면 하나라도 맞으면 통과
const anyOf = (values, test) => values.length === 0 || values.some(test)

export function sampleProductList({ category, type = [], keyword, color = [], brandId = [], sizeId = [], materialId = [], sort, page, size, minPrice, maxPrice, ...dims }) {
  const q = (keyword ?? '').trim().toLowerCase()
  const hasDims = Object.values(dims).some(Boolean)
  const found = sampleProducts.filter((p) => {
    if (p.hidden || (category !== 'all' && p.category !== category)) return false
    if (!anyOf(type, (t) => p.type === t) || !anyOf(color, (c) => p.color.includes(c)) || !inRange(p.price, minPrice, maxPrice)) return false
    const detail = getSampleDetail(p.id)
    if (!anyOf(brandId, (id) => detail.brand === sampleBrandName(id))) return false
    if (!anyOf(sizeId, (id) => detail.options.some((o) => o.size === sampleSizeName(id)))) return false
    if (!anyOf(materialId, (id) => detail.materials.some(([name]) => name === sampleMaterialName(id)))) return false
    if (q && ![p.name, detail.brand, p.type, categoryName[p.category], ...p.tags].some((v) => v.toLowerCase().includes(q))) return false
    // 가구 옵션 중 하나라도 모든 치수 범위에 들어오면 통과
    return !hasDims || (p.category === 'furniture' && detail.options.some((o) =>
      inRange(o.widthMm, dims.minWidth, dims.maxWidth) && inRange(o.depthMm, dims.minDepth, dims.maxDepth) &&
      inRange(o.heightMm, dims.minHeight, dims.maxHeight)))
  })
  // 샘플은 배열 앞쪽이 최신이다 (sort는 값이 같으면 원래 순서를 지킨다)
  const by = {
    rating: (a, b) => (b.rating ?? 0) - (a.rating ?? 0),
    priceAsc: (a, b) => a.price - b.price,
    priceDesc: (a, b) => b.price - a.price,
  }[sort]
  if (by) found.sort(by)
  return {
    items: found.slice((page - 1) * size, page * size).map((p) => ({ ...p, id: p.productNo ?? p.id })),
    total: found.length,
    totalPages: Math.ceil(found.length / size),
    types: sampleTypes(category),
  }
}
