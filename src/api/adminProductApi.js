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
 * 첫 사진은 대표(MAIN), 나머지는 상세(DETAIL), 의류의 피팅 이미지는 색상(FITTING), 가구의 배치 사진은 옵션(PLACEMENT)에 붙는다.
 * 사진이 실패해도 상품은 이미 저장됐으므로 실패한 장수만 돌려준다 → { productId, saleStatus, failedImages }
 */
// 등록·수정 화면의 입력(v)을 서버 본문으로 바꾼다. 수정(edit)이면 이미 있는 옵션은 번호와 화면에서 보던 재고를 함께 보내고,
// 색상·사이즈는 바꿀 수 없어서 원래 값을 그대로 보낸다(서버가 같은 값인지 확인한다). 색상 목록도 지금 그대로 보낸다.
function productBody(v, form, edit) {
  const clothes = v.category === 'clothes'
  const lookups = form[v.category]
  const sizeIdOf = new Map(lookups.sizes.map((s) => [s.sizeName, s.sizeId]))
  const materialIdOf = new Map(lookups.materials.map((m) => [m.materialName, m.materialId]))
  const brand = lookups.brands.find((b) => String(b.brandId) === v.brand)
  const spec = (o) => ({ furnitureSpec: { widthMm: Number(o.widthMm), depthMm: Number(o.depthMm), heightMm: Number(o.heightMm) } })
  return {
    categoryId: form.subs[v.type]?.categoryId ?? null,
    brandId: brand ? brand.brandId : null,
    productName: v.name.trim(),
    description: v.description.trim(),
    basePrice: Number(v.price),
    colors: edit ? v.colors : v.color ? [v.color] : [],
    materials: v.materials.filter((m) => m.name.trim()).map((m) => ({
      materialId: materialIdOf.get(m.name) ?? null, ...(clothes ? { ratio: Number(m.ratio) } : {}),
    })),
    tagIds: v.tagIds,
    options: v.options.map((o) => {
      const money = { priceAdjustment: Number(o.extraPrice), stock: Number(o.stock) }
      if (edit && o.optionId) {
        return {
          optionId: o.optionId, color: o.color ?? null, ...money, expectedStock: o.originalStock,
          ...(clothes ? { sizeId: sizeIdOf.get(o.size) ?? null } : spec(o)),
        }
      }
      return {
        ...money, ...(edit && v.color ? { color: v.color } : {}),
        ...(clothes ? { sizeId: sizeIdOf.get(o.size) ?? null } : { optionName: o.name.trim(), ...spec(o) }),
      }
    }),
  }
}

// 사진 한 장 올리기 (multipart). 실패하면 예외
async function uploadImage(productId, file, fields) {
  const body = new FormData()
  body.append('image', file)
  for (const [k, value] of Object.entries(fields)) if (value != null) body.append(k, value)
  await api.post(`/admin/products/${productId}/images`, body)
}

// 새로 고른 가구 배치 사진 → [{ image, optionId }]. 새 옵션은 저장 응답에서 같은 이름의 옵션 번호를 찾는다(상품 안에서 이름이 겹치지 않는다)
function newPlacements(v, savedOptions) {
  if (v.category !== 'furniture') return []
  return v.options
    .filter((o) => o.placementImage && !o.placementImage.imageId)
    .map((o) => ({ image: o.placementImage, optionId: o.optionId ?? savedOptions.find((s) => s.optionName === o.name.trim())?.optionId }))
}
const placementUpload = (productId, { image, optionId }) => async () => {
  if (!optionId) throw new Error('옵션 번호를 찾지 못했어요')
  await uploadImage(productId, await fileOf(image), { imageType: 'PLACEMENT', productOptionId: optionId })
}

export async function createAdminProduct(v, form) {
  const clothes = v.category === 'clothes'
  const created = await api.post('/admin/products', productBody(v, form, false))
  const upload = (fields) => () => uploadImage(created.productId, fields.file, { ...fields, file: undefined })

  const uploads = v.images.map((img, i) => upload({ file: img.file, imageType: i === 0 ? 'MAIN' : 'DETAIL', sortOrder: i === 0 ? null : i }))
  if (clothes && v.fittingImage) uploads.push(upload({ file: v.fittingImage.file, imageType: 'FITTING', productColorId: created.colors[0]?.productColorId }))
  for (const p of newPlacements(v, created.options ?? [])) uploads.push(placementUpload(created.productId, p))
  let failedImages = 0
  for (const work of uploads) {
    try {
      await work()
    } catch {
      failedImages += 1
    }
  }
  return { productId: created.productId, saleStatus: created.saleStatus, failedImages }
}

// ── F-ADM-05 상품 수정 ──

const toFormImage = (i) => ({ key: `img-${i.productImageId}`, url: i.imageUrl, imageId: i.productImageId })
const numText = (n) => (n == null ? '' : String(Number(n)))

/**
 * 수정 화면에 채울 지금 정보. 상품 상세 API(GET /api/products/{id})는 판매 중지 상품도 준다(삭제 상품은 404).
 * 사용 중지된 태그는 상세에 없어서 저장하면 빠진다. originalImages·originalFitting은 저장할 때 사진을 맞추는 기준이다.
 */
export async function fetchAdminProductForEdit({ productId }, options) {
  if (!productId) return null
  const p = await api.get(`/products/${encodeURIComponent(productId)}`, options)
  const byOrder = (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)
  const photos = [...p.images.filter((i) => i.imageType === 'MAIN'), ...p.images.filter((i) => i.imageType === 'DETAIL').sort(byOrder)].map(toFormImage)
  const fitting = p.images.find((i) => i.imageType === 'FITTING')
  const placementOf = (optionId) => {
    const found = p.images.find((i) => i.imageType === 'PLACEMENT' && i.productOptionId === optionId)
    return found ? toFormImage(found) : null
  }
  return {
    productId: p.productId,
    category: p.category.categoryType === 'FURNITURE' ? 'furniture' : 'clothes',
    type: p.category.categoryName,
    name: p.productName,
    brand: p.brand ? String(p.brand.brandId) : '',
    price: String(p.basePrice),
    color: p.colors[0]?.colorName ?? '',
    colors: p.colors.map((c) => c.colorName),
    description: p.description ?? '',
    materials: p.materials.length ? p.materials.map((m) => ({ name: m.name, ratio: numText(m.ratio) })) : [{ name: '', ratio: '' }],
    tagIds: p.tagGroups.flatMap((g) => g.tags.map((t) => t.tagId)),
    options: p.options.map((o) => ({
      key: `opt-${o.optionId}`, optionId: o.optionId, color: o.color, size: o.sizeName ?? '', name: o.optionName,
      widthMm: numText(o.widthMm), depthMm: numText(o.depthMm), heightMm: numText(o.heightMm),
      extraPrice: o.price - p.basePrice, stock: o.stock, originalStock: o.stock, placementImage: placementOf(o.optionId),
    })),
    images: photos,
    fittingImage: fitting ? toFormImage(fitting) : null,
    originalImages: photos,
    originalFitting: fitting ? toFormImage(fitting) : null,
    // 옵션별 배치 사진의 처음 상태 (옵션을 빼거나 사진을 바꾸면 이전 사진을 지운다)
    originalPlacements: p.images.filter((i) => i.imageType === 'PLACEMENT').map((i) => ({ optionId: i.productOptionId, imageId: i.productImageId })),
  }
}

// 이미 올린 사진을 다른 자리(대표↔상세, 순서)로 옮기려면 같은 파일을 다시 올린다
async function fileOf(img) {
  if (img.file) return img.file
  const res = await fetch(img.url)
  if (!res.ok) throw new Error(`사진을 읽지 못했어요: ${img.url}`)
  const blob = await res.blob()
  return new File([blob], img.url.split('/').pop() || 'image.jpg', { type: blob.type })
}

/**
 * 사진을 화면 순서(첫 장 = 대표)에 맞춘다. 앞에서부터 그대로인 사진은 두고, 처음 달라진 자리부터는 다시 올린다.
 * 상세는 10장 제한이 있어 빠진 사진을 먼저 지우고, 대표는 0장이 되지 않게 새 대표를 올린 뒤 이전 대표를 지운다.
 * → 실패한 장수
 */
async function syncImages(productId, v, saved) {
  const del = (imageId) => api.delete(`/admin/products/${productId}/images/${imageId}`)
  const before = v.originalImages ?? []
  let same = 0
  while (same < v.images.length && same < before.length && v.images[same].imageId === before[same].imageId) same += 1
  const kept = new Set(v.images.slice(0, same).map((i) => i.imageId))
  const removed = before.filter((i) => !kept.has(i.imageId)).map((i) => i.imageId)
  const oldMain = before[0]?.imageId
  const toUpload = v.images.slice(same)
  const files = await Promise.all(toUpload.map((img) => fileOf(img).catch(() => null))) // 지우기 전에 미리 받아 둔다
  let failed = 0
  const attempt = async (work) => { try { await work() } catch { failed += 1 } }

  for (const imageId of removed) if (imageId !== oldMain) await attempt(() => del(imageId))
  for (let j = 0; j < toUpload.length; j += 1) {
    const at = same + j
    if (!files[j]) { failed += 1; continue }
    let ok = true
    await attempt(async () => {
      try { await uploadImage(productId, files[j], { imageType: at === 0 ? 'MAIN' : 'DETAIL', sortOrder: at === 0 ? null : at }) } catch (e) { ok = false; throw e }
    })
    if (ok && at === 0 && removed.includes(oldMain)) await attempt(() => del(oldMain))
  }

  // 피팅 이미지 (색상당 1장): 바꾸거나 지웠으면 이전 것을 먼저 지운다
  const oldFit = v.originalFitting
  if (oldFit && v.fittingImage?.imageId !== oldFit.imageId) await attempt(() => del(oldFit.imageId))
  if (v.category === 'clothes' && v.fittingImage && !v.fittingImage.imageId) {
    const color = saved.colors.find((c) => c.colorName === v.color) ?? saved.colors[0]
    await attempt(() => uploadImage(productId, v.fittingImage.file, { imageType: 'FITTING', productColorId: color?.productColorId }))
  }

  // 가구 배치 사진 (옵션당 1장): 옵션을 뺐거나 사진을 바꾸거나 지웠으면 이전 것을 먼저 지우고 새 사진을 올린다
  const nowImageOf = new Map(v.options.filter((o) => o.optionId).map((o) => [o.optionId, o.placementImage?.imageId]))
  for (const old of v.originalPlacements ?? []) {
    if (nowImageOf.get(old.optionId) !== old.imageId) await attempt(() => del(old.imageId))
  }
  for (const p of newPlacements(v, saved.options ?? [])) await attempt(placementUpload(productId, p))
  return failed
}

/** PUT /api/admin/products/{id}로 저장하고 사진을 맞춘다 → { productId, saleStatus, failedImages } */
export async function updateAdminProduct(productId, v, form) {
  const saved = await api.put(`/admin/products/${encodeURIComponent(productId)}`, productBody(v, form, true))
  const failedImages = await syncImages(saved.productId, v, saved)
  return { productId: saved.productId, saleStatus: saved.saleStatus, failedImages }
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
