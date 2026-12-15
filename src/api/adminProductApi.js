import { saleStatusLabel } from '../data/sampleAdmin.js'
import { api } from './client.js'
import { fetchTagGroups } from './adminTagApi.js'
import { fetchCategories } from './productApi.js'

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

/**
 * F-ADM-06 판매 상태 변경 (ON_SALE / SOLD_OUT / STOPPED). 판매 중으로 열어도 살 수 있는 옵션이 없으면 SOLD_OUT으로 돌아온다.
 * 판매 중지하면 AI 검색에서 빠지고, 다시 열면 AI 검색 데이터를 다시 만든다. 없거나 삭제된 상품은 404
 */
export async function setSaleStatus(productId, saleStatus) {
  const r = await api.patch(`/admin/products/${encodeURIComponent(productId)}/status`, { saleStatus })
  return { saleStatus: r.saleStatus }
}

/** F-ADM-06 상품 삭제 (소프트 삭제: 주문·리뷰 기록은 남고 쇼핑 화면·AI 검색에서 빠진다). 되돌릴 수 없다 */
export async function deleteAdminProduct(productId) {
  await api.delete(`/admin/products/${encodeURIComponent(productId)}`)
}

// ── F-ADM-03 상품 등록 ──

const rootTypes = { clothes: 'CLOTHING', furniture: 'FURNITURE' }

/**
 * 등록 화면의 선택지를 한 번에 불러온다 (카테고리를 바꿔도 다시 부르지 않게 의류·가구 모두).
 * → { clothes: { brands, sizes, materials, colors }, furniture: {...},
 *     subs: { 티셔츠: { categoryId, required: [필수 분류 번호] }, ... }, tagGroups: 태그 관리와 같은 모양 }
 */
export async function fetchProductForm(_query, options) {
  const roots = await fetchCategories()
  const [tagGroups, ...parts] = await Promise.all([
    fetchTagGroups(null, options),
    ...Object.entries(rootTypes).map(async ([key, categoryType]) => {
      const root = roots.find((c) => c.categoryType === categoryType)
      const [filters, subs] = await Promise.all([
        api.get('/filters', { ...options, params: { categoryId: root.categoryId } }),
        Promise.all(root.children.map(async (sub) => {
          const groups = await api.get(`/admin/categories/${sub.categoryId}/tag-groups`, options)
          return [sub.categoryName, { categoryId: sub.categoryId, required: groups.filter((g) => g.isRequired).map((g) => g.tagGroupId) }]
        })),
      ])
      const { brands, sizes, materials, colors } = filters
      return { key, lookups: { brands, sizes, materials, colors }, subs }
    }),
  ])
  return {
    ...Object.fromEntries(parts.map((p) => [p.key, p.lookups])),
    subs: Object.fromEntries(parts.flatMap((p) => p.subs)),
    tagGroups,
  }
}

/**
 * 등록 화면의 입력(v)을 서버 모양으로 바꿔 등록하고, 이어서 사진을 한 장씩 올린다.
 * 첫 사진은 대표(MAIN), 나머지는 상세(DETAIL), 의류의 피팅 이미지는 색상(FITTING)에 붙는다.
 * 사진이 실패해도 상품은 이미 저장됐으므로 실패한 장수만 돌려준다 → { productId, saleStatus, failedImages }
 */
export async function createAdminProduct(v, form) {
  const clothes = v.category === 'clothes'
  const lookups = form[v.category]
  const sizeIdOf = new Map(lookups.sizes.map((s) => [s.sizeName, s.sizeId]))
  const materialIdOf = new Map(lookups.materials.map((m) => [m.materialName, m.materialId]))
  const brand = lookups.brands.find((b) => String(b.brandId) === v.brand)
  const created = await api.post('/admin/products', {
    categoryId: form.subs[v.type]?.categoryId ?? null,
    brandId: brand ? brand.brandId : null,
    productName: v.name.trim(),
    description: v.description.trim(),
    basePrice: Number(v.price),
    colors: v.color ? [v.color] : [],
    materials: v.materials.filter((m) => m.name.trim()).map((m) => ({
      materialId: materialIdOf.get(m.name) ?? null, ...(clothes ? { ratio: Number(m.ratio) } : {}),
    })),
    tagIds: v.tagIds,
    options: v.options.map((o) => ({
      priceAdjustment: Number(o.extraPrice), stock: Number(o.stock),
      ...(clothes
        ? { sizeId: sizeIdOf.get(o.size) ?? null }
        : { optionName: o.name.trim(), furnitureSpec: { widthMm: Number(o.widthMm), depthMm: Number(o.depthMm), heightMm: Number(o.heightMm) } }),
    })),
  })

  const uploads = v.images.map((img, i) => ({ file: img.file, imageType: i === 0 ? 'MAIN' : 'DETAIL', sortOrder: i === 0 ? null : i }))
  if (clothes && v.fittingImage) uploads.push({ file: v.fittingImage.file, imageType: 'FITTING', productColorId: created.colors[0]?.productColorId })
  let failedImages = 0
  for (const { file, ...fields } of uploads) {
    const body = new FormData()
    body.append('image', file)
    for (const [k, value] of Object.entries(fields)) if (value != null) body.append(k, value)
    try {
      await api.post(`/admin/products/${created.productId}/images`, body)
    } catch {
      failedImages += 1
    }
  }
  return { productId: created.productId, saleStatus: created.saleStatus, failedImages }
}

// 서버 오류의 필드 이름(materials[1].ratio 등) → 등록 화면의 입력칸
const formFieldOf = {
  categoryId: 'type', productName: 'name', brandId: 'brand', basePrice: 'price', description: 'description',
  colors: 'color', materials: 'materials', tagIds: 'tagIds', options: 'options', measures: 'options',
}
/** 400 오류를 { 입력칸: 첫 메시지 }로 바꾼다. 입력칸에 붙일 수 없는 오류는 form으로 모은다 */
export function productFormErrors(error) {
  const found = {}
  for (const { field, message } of error.errors ?? []) {
    const key = formFieldOf[String(field).split(/[.[]/)[0]] ?? 'form'
    found[key] ??= message
  }
  if (!Object.keys(found).length) found.form = error.message || '등록하지 못했어요. 잠시 후 다시 시도해 주세요.'
  return found
}
