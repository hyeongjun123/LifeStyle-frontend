import { getSampleDetail } from './sampleProductDetail.js'

// 가상 피팅에서 한 번에 입어 보는 옷의 종류(자리). 자리마다 한 벌씩 고른다.
// 종류를 늘릴 때(예: 신발, 모자)는 여기에 한 줄만 추가하면 고르기·피팅·담기 화면에 모두 반영된다.
//   { key: 'shoes', label: '신발', types: ['스니커즈', '구두'] }
// types는 하위 카테고리 이름(tblCategory)이다. 어느 자리에도 없는 종류는 피팅 목록에 나오지 않는다.
export const fittingSlots = [
  { key: 'top', label: '상의', types: ['티셔츠', '셔츠', '니트'] },
  { key: 'outer', label: '아우터', types: ['아우터'] },
  { key: 'bottom', label: '하의', types: ['팬츠', '데님'] },
]

// 피팅 모델이 한 번에 받는 최대 벌 수
export const FITTING_MAX_ITEMS = 5

export const slotOf = (type) => fittingSlots.find((s) => s.types.includes(type)) ?? null
export const canFit = (product) => Boolean(product && product.category === 'clothes' && product.canTry && slotOf(product.type))

// 주소에는 'a048,a030'처럼 상품 id를 쉼표로 잇는다. 그래서 새로고침이나 뒤로 가기에도 고른 옷이 남는다.
// 입어 볼 수 없는 상품은 빼고, 같은 자리에 두 벌이 있으면 뒤에 고른 것만 남긴다.
export function parseOutfit(text) {
  const bySlot = new Map()
  for (const id of (text ?? '').split(',').filter(Boolean)) {
    const product = getSampleDetail(id)
    if (canFit(product)) bySlot.set(slotOf(product.type).key, product)
  }
  return fittingSlots.map((s) => bySlot.get(s.key)).filter(Boolean).slice(0, FITTING_MAX_ITEMS)
}
export const outfitText = (products) => products.map((p) => p.id).join(',')

// 고른 옷과 종류 필터를 그대로 들고 옷 고르기 화면으로 간다
export function pickerPath(products, type) {
  const params = []
  if (products.length) params.push(`items=${outfitText(products)}`)
  if (type) params.push(`type=${encodeURIComponent(type)}`)
  return params.length ? `/fitting?${params.join('&')}` : '/fitting'
}
