// 관리자 상품·태그 관리(M-01, M-06) 샘플 저장소. 태그 관리는 개발용 샘플 로그인에서만 쓰고, 상품 관리는 아직 모두 샘플이다.
// 화면에서 바꾼 값은 메모리에만 남고 새로고침하면 원래대로 돌아간다.
// 저장한 상품은 쇼핑 화면 샘플(sampleProducts)에도 바로 반영한다. 새 상품은 추가하고, 판매 중지·삭제 상품은 숨긴다.
import { getSampleDetail, staticDetail } from './sampleProductDetail.js'
import { kindOf, sampleProducts, sizesByKind, subCategories } from './sampleProducts.js'

export const saleStatusLabel = { ON_SALE: '판매 중', SOLD_OUT: '품절', STOPPED: '판매 중지', DELETED: '삭제' }
export const categoryLabel = { clothes: '의류', furniture: '가구' }
export const typeOptions = { clothes: subCategories.clothes.map((c) => c.name), furniture: subCategories.furniture.map((c) => c.name) }
// 기본 색상 + 더미 상품에 쓰인 색상(오크·월넛 같은 가구 마감 포함)
export const colorOptions = [...new Set(['블랙', '화이트', '아이보리', '그레이', '네이비', '베이지', '브라운', '카키', ...sampleProducts.map((p) => p.color)])]
export const sizesForType = (type) => sizesByKind[kindOf(type)] ?? []
export const MAX_DETAIL_IMAGES = 10
export const tagScopeLabel = { clothes: '의류', furniture: '가구', common: '공용' }

// ── 태그 (사용자 결정: 의류·가구·공용 세 갈래, 필수 분류 없음, 개수 제한 없음) ──
let nextId = 100
const id = () => nextId++
const group = (scope, name, tags) => ({ groupId: id(), scope, name, tags: tags.map((t) => ({ tagId: id(), name: t, enabled: true })) })
// 분류·태그 이름은 DB 더미(tblTagGroup·tblTag)와 같다. 공용 '색감'은 공용 분류 예시(더미 상품에는 안 붙어 있음).
const tagGroups = [
  group('clothes', '스타일', ['캐주얼', '미니멀', '스트릿', '클래식', '아메카지']),
  group('clothes', '계절', ['봄', '여름', '가을', '겨울']),
  group('clothes', '핏', ['오버핏', '레귤러핏', '슬림핏', '와이드핏']),
  group('clothes', '상황', ['데일리', '출근', '데이트', '여행', '운동']),
  group('furniture', '인테리어 스타일', ['모던', '미니멀 인테리어', '내추럴', '빈티지', '미드센추리']),
  group('furniture', '공간', ['거실', '침실', '주방', '서재', '원룸']),
  group('furniture', '분위기', ['아늑한', '깔끔한', '따뜻한', '고급스러운']),
  group('common', '색감', ['웜톤', '쿨톤', '모노톤']),
]
const allTags = () => tagGroups.flatMap((g) => g.tags.map((t) => ({ ...t, group: g })))
export const findTag = (tagId) => allTags().find((t) => t.tagId === tagId)
const tagIdsByName = (names, category) => names
  .map((n) => allTags().find((t) => t.name === n && (t.group.scope === category || t.group.scope === 'common'))?.tagId)
  .filter(Boolean)
// 상품 편집 때 고를 수 있는 분류: 그 상품군의 분류 + 공용 분류
export const groupsFor = (category) => tagGroups.filter((g) => g.scope === category || g.scope === 'common')

// ── 상품 ──
export const adminProducts = sampleProducts.map((p, i) => {
  const d = getSampleDetail(p.id, { withHidden: true })
  const clothes = p.category === 'clothes'
  return {
    productId: p.id, category: p.category, type: p.type, name: p.name, brand: d.brand, price: p.price, color: p.color,
    description: d.description,
    saleStatus: p.saleStatus ?? (p.soldOut ? 'SOLD_OUT' : 'ON_SALE'), manualSoldOut: p.saleStatus === 'SOLD_OUT',
    materials: d.materials.map(([name, ratio]) => ({ name, ratio: ratio ?? '' })),
    tagIds: tagIdsByName(p.tags, p.category),
    options: d.options.map((o) => (clothes
      ? { key: id(), size: o.size, extraPrice: o.extraPrice, stock: o.stock }
      : { key: id(), name: o.label, widthMm: o.widthMm, depthMm: o.depthMm, heightMm: o.heightMm, extraPrice: o.extraPrice, stock: o.stock })),
    images: [p.imageUrl, ...d.gallery].map((url) => ({ key: id(), url })), // 첫 번째 = 대표 사진
    fittingImage: clothes && d.canTry ? { key: id(), url: p.imageUrl } : null, // 피팅용 = 옷걸이 정면 대표 사진
    updatedAt: `2026-12-0${(i % 8) + 1}`,
  }
})
export const findAdminProduct = (productId) => adminProducts.find((p) => p.productId === productId)
export const totalStock = (p) => p.options.reduce((sum, o) => sum + (Number(o.stock) || 0), 0)

// 판매 가능한 모든 옵션 재고가 0이면 자동 품절, 재입고되면 자동 품절만 풀린다 (F-ADM-06)
function settleStatus(p) {
  if (p.saleStatus === 'STOPPED' || p.saleStatus === 'DELETED') return
  if (p.manualSoldOut) p.saleStatus = 'SOLD_OUT'
  else p.saleStatus = totalStock(p) === 0 ? 'SOLD_OUT' : 'ON_SALE'
}

// 쇼핑 화면 샘플에 반영: 목록 카드 값과 상세(옵션·재고·소재·사진)까지. 실제로는 같은 DB를 읽으니 필요 없는 단계다.
// 새 상품은 쇼핑 목록 맨 앞(신상품)에 넣고, 판매 중지·삭제 상품은 목록·검색·상세에서 숨긴다(장바구니·주문 기록은 남는다).
const num = (v) => Number(v) || 0
function syncStorefront(p) {
  let shop = sampleProducts.find((s) => s.id === p.productId)
  if (!shop) {
    shop = { id: p.productId, rating: null, reviewCount: 0 }
    sampleProducts.unshift(shop)
  }
  const clothes = p.category === 'clothes'
  const prev = staticDetail(p.productId) ?? {}
  const sizes = p.options.map((o) => o.size)
  Object.assign(shop, {
    category: p.category, name: p.name, brand: p.brand || 'FORM & ROOM', price: Number(p.price), color: p.color, type: p.type,
    imageUrl: p.images[0]?.url ?? shop.imageUrl,
    saleStatus: p.saleStatus, soldOut: p.saleStatus !== 'ON_SALE',
    hidden: p.saleStatus === 'STOPPED' || p.saleStatus === 'DELETED',
    tags: p.tagIds.map(findTag).filter((t) => t?.enabled).map((t) => t.name),
    detail: {
      brand: p.brand || 'FORM & ROOM', description: p.description, features: prev.features ?? [],
      materials: p.materials.filter((m) => m.name).map((m) => [m.name, m.ratio === '' ? null : Number(m.ratio)]),
      gallery: p.images.slice(1).map((i) => i.url),
      ...(clothes ? {
        color: p.color, sizes,
        stock: Object.fromEntries(p.options.map((o) => [o.size, num(o.stock)])),
        extra: Object.fromEntries(p.options.map((o) => [o.size, num(o.extraPrice)])),
        measures: (prev.measures ?? []).filter((m) => sizes.includes(m.size)),
        fitting: Boolean(p.fittingImage),
      } : {
        options: p.options.map((o) => ({ label: o.name, w: num(o.widthMm), d: num(o.depthMm), h: num(o.heightMm), extra: num(o.extraPrice), stock: num(o.stock) })),
        placement: prev.placement ?? false,
      }),
    },
  })
}

const today = () => new Date().toLocaleDateString('sv-SE')
export function saveAdminProduct(values) {
  const existing = values.productId && findAdminProduct(values.productId)
  const target = existing || { productId: `new-${id()}`, saleStatus: 'ON_SALE', manualSoldOut: false }
  Object.assign(target, values, { productId: target.productId, updatedAt: today() })
  settleStatus(target)
  if (!existing) adminProducts.unshift(target)
  syncStorefront(target)
  return target
}
export function setSaleStatus(productId, status) {
  const p = findAdminProduct(productId)
  if (status === 'SOLD_OUT') { p.manualSoldOut = true; p.saleStatus = 'SOLD_OUT' }
  else if (status === 'ON_SALE') { p.manualSoldOut = false; p.saleStatus = 'ON_SALE'; settleStatus(p) } // 재고가 0이면 다시 품절
  else { p.manualSoldOut = false; p.saleStatus = status }
  p.updatedAt = today()
  syncStorefront(p)
  return p
}
// 소프트 삭제: 목록에서 '삭제' 상태로만 남긴다 (주문 기록 보존)
export const deleteAdminProduct = (productId) => setSaleStatus(productId, 'DELETED')

// ── 상품 관리 화면이 쓰는 모양 (adminProductApi와 같다). 개발용 샘플 로그인에서만 쓴다 ──
export function sampleAdminProducts({ status, category, keyword, page = 1, size = 20 }) {
  const q = keyword?.trim().toLowerCase()
  const found = adminProducts.filter((p) => (!status || p.saleStatus === status) && (!category || p.category === category)
    && (!q || [p.name, p.brand, p.type, ...p.tagIds.map((tagId) => findTag(tagId)?.name ?? '')].some((v) => v.toLowerCase().includes(q))))
  return {
    items: found.slice((page - 1) * size, page * size).map((p) => ({
      productId: p.productId, name: p.name, brand: p.brand, group: categoryLabel[p.category], type: p.type, price: Number(p.price),
      saleStatus: p.saleStatus, imageUrl: p.images[0]?.url ?? null, stock: totalStock(p), optionCount: p.options.length,
      soldOutCount: p.options.filter((o) => !Number(o.stock)).length, updatedAt: p.updatedAt,
    })),
    totalPages: Math.ceil(found.length / size), total: found.length,
  }
}
export const sampleAdminProductCounts = (query) =>
  Object.fromEntries(Object.keys(saleStatusLabel).map((status) => [status, sampleAdminProducts({ ...query, status }).total]))
export const sampleStockOptions = ({ productId }) => findAdminProduct(productId)?.options.map((o) => ({
  optionId: o.key, name: o.size ?? o.name, price: Number(findAdminProduct(productId).price) + num(o.extraPrice), stock: num(o.stock), status: num(o.stock) ? 'ON_SALE' : 'SOLD_OUT',
})) ?? null
// 재고 수정: 보던 재고와 다르면 실패, 재고에 따라 상품 품절이 자동으로 바뀐다
function changeSampleStock(optionId, stock, expected) {
  const p = adminProducts.find((x) => x.options.some((o) => o.key === optionId))
  const o = p.options.find((x) => x.key === optionId)
  if (num(o.stock) !== expected) return { error: `그사이 재고가 바뀌었어요. 지금 재고는 ${num(o.stock)}개예요.` }
  o.stock = stock
  p.updatedAt = today()
  settleStatus(p)
  syncStorefront(p)
  return { stock, status: stock ? 'ON_SALE' : 'SOLD_OUT', productStatus: p.saleStatus }
}

// ── 태그 변경 ──
const usedBy = (tagId) => adminProducts.filter((p) => p.saleStatus !== 'DELETED' && p.tagIds.includes(tagId))
const tagUsage = (tagId) => usedBy(tagId).length
const resync = (tagId) => { const list = usedBy(tagId); list.forEach(syncStorefront); return list.length }

function addTag(groupId, name) {
  const g = tagGroups.find((x) => x.groupId === groupId)
  if (g.tags.some((t) => t.name === name)) return { error: '이 분류에 같은 이름의 태그가 있어요.' }
  g.tags.push({ tagId: id(), name, enabled: true })
  return {}
}
function renameTag(tagId, name) {
  const g = tagGroups.find((x) => x.tags.some((t) => t.tagId === tagId))
  if (g.tags.some((t) => t.name === name && t.tagId !== tagId)) return { error: '이 분류에 같은 이름의 태그가 있어요.' }
  g.tags.find((t) => t.tagId === tagId).name = name
  return { affected: resync(tagId) }
}
function setTagEnabled(tagId, enabled) {
  tagGroups.flatMap((g) => g.tags).find((t) => t.tagId === tagId).enabled = enabled
  return { affected: resync(tagId) }
}
// 상품에 붙어 있으면 지우지 않고 사용 중지를 권한다
function deleteTag(tagId) {
  if (tagUsage(tagId)) return { error: '상품에 붙어 있는 태그는 지울 수 없어요. 사용 중지해 주세요.' }
  tagGroups.forEach((g) => { g.tags = g.tags.filter((t) => t.tagId !== tagId) })
  return {}
}
function addGroup(scope, name) {
  // 서버(DB UNIQUE)처럼 분류 이름은 의류·가구·공용 전체에서 하나
  if (tagGroups.some((g) => g.name === name)) return { error: '같은 이름의 분류가 있어요.' }
  tagGroups.push({ groupId: id(), scope, name, tags: [] })
  return {}
}
function renameGroup(groupId, name) {
  const g = tagGroups.find((x) => x.groupId === groupId)
  if (tagGroups.some((x) => x !== g && x.name === name)) return { error: '같은 이름의 분류가 있어요.' }
  g.name = name
  return {}
}
function deleteGroup(groupId) {
  const g = tagGroups.find((x) => x.groupId === groupId)
  if (g.tags.length) return { error: '태그가 남아 있는 분류는 지울 수 없어요. 태그를 먼저 정리해 주세요.' }
  tagGroups.splice(tagGroups.indexOf(g), 1)
  return {}
}

/** 태그 관리 화면이 쓰는 모양 (서버의 fetchTagGroups와 같다) */
export const sampleTagGroups = () => tagGroups.map((g) => ({ ...g, tags: g.tags.map((t) => ({ ...t, used: tagUsage(t.tagId) })) }))
// 서버처럼 실패하면 오류를 던진다
export const orThrow = (change) => async (...args) => {
  const result = change(...args)
  if (result.error) throw Object.assign(new Error(result.error), { status: 409 })
  return result
}
export const sampleTagApi = Object.fromEntries(Object.entries({ addTag, renameTag, setTagEnabled, deleteTag, addGroup, renameGroup, deleteGroup })
  .map(([name, change]) => [name, orThrow(change)]))
// canCreate·canEdit: 상품 등록·수정 화면을 연다 (서버 API도 있어서 서버·샘플 모두 true)
// 등록 화면 선택지(adminProductApi.fetchProductForm)의 샘플 모양. null이면 글자 입력칸·샘플 태그 분류를 그대로 쓴다
export const sampleProductForm = () => ({
  clothes: { brands: null, materials: null, colors: colorOptions }, furniture: { brands: null, materials: null, colors: colorOptions },
  subs: null, tagGroups: null,
})

export const sampleProductApi = {
  changeStock: orThrow(changeSampleStock), setSaleStatus: orThrow(setSaleStatus), deleteAdminProduct: orThrow(deleteAdminProduct), canCreate: true, canEdit: true,
}
